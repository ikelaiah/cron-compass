const {test} = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {runInNewContext} = require('node:vm')
const html = readFileSync(__dirname+'/index.html','utf8')
const {parse,parseCrontab,nextRuns,inspect,weekly,sharedOutputs,tip,diagnostics,repairChanges} = runInNewContext(html.split('<script id="engine">')[1].split('</script>')[0]+';({parse,parseCrontab,nextRuns,inspect,weekly,sharedOutputs,tip,diagnostics,repairChanges})')
function predictions(line,now='2025-01-03T23:45Z',local=false){
  return Array.from(nextRuns(parse(line),new Date(now),local),d=>d.toISOString().slice(0,16))
}
test('weekday rollover skips the current minute and weekends',()=>{
  assert.deepEqual(predictions('*/15 * * * mon-fri'),['2025-01-06T00:00','2025-01-06T00:15','2025-01-06T00:30','2025-01-06T00:45','2025-01-06T01:00'])
})
test('lists, named months and stepped ranges',()=>{
  assert.equal(predictions('0,30 8-18/2 * JAN,MAR 7')[2],'2025-01-05T10:00')
})
test('date and weekday restrictions use OR',()=>{
  assert.equal(predictions('0 0 7 * MON')[1],'2025-01-07T00:00')
  assert.equal(predictions('0 0 */2 * MON')[0],'2025-01-13T00:00')
})
test('sparse and impossible dates',()=>{
  assert.equal(predictions('0 0 29 FEB *')[4],'2044-02-29T00:00')
  assert.deepEqual(predictions('0 0 31 FEB *'),[])
})
test('local time skips nonexistent times and includes both repeated times',()=>{
  const old=process.env.TZ
  try{
    process.env.TZ='America/New_York'
    assert.equal(predictions('30 2 * * *','2025-03-09T05:00Z',true)[0],'2025-03-10T06:30')
    assert.deepEqual(predictions('30 1 * * *','2025-11-02T04:00Z',true).slice(0,2),['2025-11-02T05:30','2025-11-02T06:30'])
  } finally {if(old) process.env.TZ=old;else delete process.env.TZ}
})
test('reject invalid fields and multiple jobs',()=>{
  for(const line of ['','@daily echo','0 * * *','60 * * * *','* 24 * * *','*/0 * * * *','* * * bad *','* * * * 5-1','* * * * 8','* * * * *\n* * * * *']) assert.throws(()=>parse(line))
})
test('shell tokens remain literal, including quoted redirects',()=>{
  const command=parse('0 0 * * *  /bin/echo "hello > world" >>out 2>&1').command
  const {details}=inspect(command)
  assert.equal(details[1][1],'"hello > world"')
  assert.equal(details[2][0],'>> out')
  assert.equal(details[3][0],'2>&1')
  assert.equal(inspect('/bin/date +%F').warnings.length,1)
  assert.equal(inspect('/bin/date +\\%F').warnings.length,0)
})
test('mixed crontab preserves line numbers and isolates errors',()=>{
  const {entries,skipped}=parseCrontab(' # jobs\r\n\r\nPATH = /bin\r\n0 1 * * * echo "a # b"\r\n61 * * * * bad\r\n0 4 * * *')
  assert.equal(skipped,2)
  assert.deepEqual(Array.from(entries,r=>r.number),[4,5,6])
  assert.equal(entries[0].job.command,'echo "a # b"')
  assert.match(entries[1].error,/Minute/)
  assert.equal(entries[2].job.summary,'At 04:00')
})
test('skip configuration and report unsupported macros',()=>{
  assert.equal(parseCrontab('# comment\nCRON_TZ=UTC\n').entries.length,0)
  assert.match(parseCrontab('@daily /opt/job').entries[0].error,/macro/)
})
test('batch and line limits are explicit and never silently truncate',()=>{
  assert.throws(()=>parseCrontab('x'.repeat(65537)),/smaller batches/)
  const {entries}=parseCrontab('x'.repeat(4097)+'\n0 0 * * * echo ok')
  assert.match(entries[0].error,/exceeds/)
  assert.equal(entries[1].job.command,'echo ok')
})

const fridaySample = ['1-5','5-7','10-1'].map((range,i)=>
  '*/15 * * * '+range+' sync'+i+' >> /var/log/sync.log 2>&1').join('\n')
const monday = new Date('2026-01-05T12:00Z')
test('Friday overlap includes only valid lines and counts exact minutes',()=>{
  const {entries}=parseCrontab(fridaySample)
  const week=weekly(entries,monday)
  assert.equal(week[4].hours[0].starts,8)
  assert.equal(week[4].hours.reduce((n,h)=>n+h.collisions,0),96)
  assert.deepEqual([...week[4].involved],[1,2])
  assert.equal(week[5].involved.size,0)
  assert.match(tip(entries[0].job,entries),/Sunday/)
  assert.doesNotMatch(tip(entries[0].job),/Both ranges/)
  assert.match(entries[2].error,/0 to 7/)
  assert.equal(entries[2].fix.preview,'*/15 * * * MON-FRI sync2 >> /var/log/sync.log 2>&1')
})
test('calendar restrictions and different minutes do not create false collisions',()=>{
  const {entries}=parseCrontab('0 1 * * MON\n5 1 * * MON\n0 1 12 JAN *')
  const first=weekly(entries,monday)[0]
  assert.equal(first.hours[1].starts,2)
  assert.equal(first.hours[1].collisions,0)
  assert.equal(weekly(entries,monday,false,1)[0].hours[1].collisions,1)
})
test('local heatmap omits spring gap and counts fall repeats without self-collisions',()=>{
  const old=process.env.TZ
  try{
    process.env.TZ='America/New_York'
    const {entries}=parseCrontab('30 1,2 * * *')
    assert.equal(weekly(entries,new Date('2025-03-09T12:00Z'),true)[6].hours[2].starts,0)
    const fallback=weekly(entries,new Date('2025-11-02T12:00Z'),true)[6].hours[1]
    assert.equal(fallback.starts,2)
    assert.equal(fallback.collisions,0)
  }finally{if(old) process.env.TZ=old;else delete process.env.TZ}
})
test('shared output detects append and truncate while ignoring input and null',()=>{
  const rows=parseCrontab('0 1 * * * a >> "a b" 2>&1\n0 2 * * * b 2>"a b"\n0 3 * * * c < "a b"\n* * * * * d >/dev/null\n* * * * * e >/dev/null').entries
  const files=sharedOutputs(rows)
  assert.equal(files.length,1)
  assert.equal(files[0].file,'a b')
  assert.equal(files[0].overwrite,true)
  assert.deepEqual([...files[0].lines],[1,2])
})
test('suggestions preserve whitespace and command and avoid guessing missing fields',()=>{
  const {entries}=parseCrontab('  0  9 * * 5-1 echo "$HOME"\n@daily echo hi\n0 2 * *')
  assert.equal(entries[0].fix.preview,'  0  9 * * 1-5 echo "$HOME"')
  assert.equal(entries[1].fix.preview,'0 0 * * * echo hi')
  assert.equal(entries[2].fix,undefined)
})

test('calendar warnings respect leap years, lists and weekday alternatives',()=>{
  for(const expr of ['0 0 31 FEB *','0 0 31 APR,JUN *']){
    assert.match(diagnostics(parse(expr)).issue,/No matching date/)
  }
  for(const expr of ['0 0 29 FEB *','0 0 31 FEB MON','0 0 31 APR,MAY *']){
    assert.equal(diagnostics(parse(expr)).issue,'')
  }
})
test('ignored clock directives are distinct from other skipped lines',()=>{
  const {zones,skipped}=parseCrontab('# CRON_TZ=UTC\nPATH=/bin\n CRON_TZ = Asia/Tokyo\nCRON_TZ=UTC')
  assert.deepEqual([...zones],['Asia/Tokyo','UTC'])
  assert.equal(skipped,4)
})
test('diagnostics identify interpreter scripts and count overlap once',()=>{
  const info=diagnostics(parse('*/15 * * * * /usr/bin/python3 -u /opt/sync.py'))
  assert.equal(info.name,'sync.py')
  assert.equal(info.warnings.length,1)
})

test('ambiguous inputs retain the five-field split and warn before prediction',()=>{
  const six=parse('0 0 9 * * * /opt/t.sh')
  assert.equal(six.command,'* /opt/t.sh')
  assert.match(diagnostics(six).assumption,/seconds field.*0 0 9 \* \*.*“\*”/)
  for(const account of ['root','www-data','service_1']){
    const job=parse('0 0 9 * * '+account+' /opt/s.sh')
    assert.match(diagnostics(job).assumption,/system crontab.*username/)
  }
  for(const command of ['/opt/app','python3 /opt/script','root','echo /tmp/test','']){
    assert.equal(diagnostics(parse('0 0 9 * * '+command)).assumption,'')
  }
})
test('invalid field offsets preserve whitespace and duplicate tokens',()=>{
  const line='  30  30 * * *  /opt/job'
  const [a,b]=parseCrontab(line).entries[0].selection
  assert.equal(line.slice(0,a),'  30  ')
  assert.equal(line.slice(b),' * * *  /opt/job')
})
test('weekday tips follow the selected schedule',()=>{
  const t=tip(parse('0 9 * * TUE'))
  assert.match(t,/Tue/)
  assert.doesNotMatch(t,/Friday/)
  assert.match(tip(parse('0 9 * * 7')),/Sunday/)
})

test('a plausible seconds field takes priority over suggesting a different hour',()=>{
  const row=parseCrontab('0 30 9 * * 1 /job').entries[0]
  assert.match(row.error,/Possible seconds field/)
  assert.equal(row.fix,undefined)
})

test('repair groups matching days but keeps changes in peak jobs visible',()=>{
  const {entries}=parseCrontab(fridaySample)
  const fixed={number:3,job:parse(entries[2].fix.preview)}
  const changes=repairChanges(weekly(entries,monday),weekly([...entries,fixed],monday),3)
  assert.equal(changes.length,2)
  assert.match(changes[0],/Mon–Thu each day · 0 → 96 shared minutes · 1 → 2 peak simultaneous jobs/)
  assert.match(changes[1],/Fri · 96 → 96 shared minutes · 2 → 3 peak simultaneous jobs/)
})
test('identical daily effects collapse into a single weekly preview',()=>{
  const {entries}=parseCrontab('0 0 * * * /one\n0 0 * * * /two')
  const changes=repairChanges(weekly(entries.slice(0,1),monday),weekly(entries,monday),2)
  assert.equal(changes.length,1)
  assert.match(changes[0],/^Mon–Sun each day/)
})

test('Quartz weekday tokens surface a provisional format with the command path',()=>{
  for(const token of ['?','MON#2','5L']){
    const info=diagnostics(parse('0 0 9 * * '+token+' /opt/work'))
    assert.match(info.assumption,/Quartz/)
    assert.equal(info.name,token+' /opt/work')
  }
})

test('unsupported Quartz placeholders never receive a five-field repair',()=>{
  for(const expr of ['0 30 9 ? * MON-FRI /opt/run','0 30 9 * * ? /opt/run','0 30 9 * * MON#2 /opt/run']){
    const row=parseCrontab(expr).entries[0]
    assert.match(row.error,/Quartz/)
    assert.equal(row.fix,undefined)
  }
  assert.equal(parseCrontab('0 9 * * 1 /bin/echo ?').entries[0].job.command,'/bin/echo ?')
})
test('repair impact separates unrelated pairs and partner times',()=>{
  const {entries}=parseCrontab('0 9 * * FRI /a\n0 9 * * FRI /b\n0 10 * * FRI /c\n0 11 * * FRI /d\n0 10,11 * * FRI /e')
  const [change]=repairChanges(weekly(entries.slice(0,4),monday),weekly(entries,monday),5)
  assert.match(change,/1 → 3 shared minutes/)
  assert.match(change,/L5 overlaps L3 at 10:00 · L5 overlaps L4 at 11:00/)
  assert.doesNotMatch(change,/L[12]\b/)
})
test('identical and intersecting patterns count every line, even across page boundaries',()=>{
  const {entries}=parseCrontab('*/15 * * * * /job\n'.repeat(125)+'15 0 * * * /extra')
  const [day]=weekly(entries,monday)
  assert.equal(day.hours[0].starts,501)
  assert.equal(day.hours[0].collisions,4)
  assert.equal(day.counts[15],126)
  assert.equal(day.involved.size,126)
})

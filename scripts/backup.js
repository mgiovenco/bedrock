import {backup,DatabaseSync} from 'node:sqlite'
import {join,resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {config} from '../src/config.js'
const dir=resolve(process.argv[2]||'backups')
mkdirSync(dir,{recursive:true,mode:0o700})
const db=new DatabaseSync(join(config().data,'bedrock.sqlite'),{readOnly:true})
const dest=join(dir,'bedrock-'+Date.now()+'.sqlite')
try {await backup(db,dest)} finally {db.close()}
const copy=new DatabaseSync(dest)
try {
  copy.exec('PRAGMA secure_delete=ON; DELETE FROM sessions; VACUUM')
  if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('Backup check failed')
  console.log(dest)
} finally {copy.close()}

import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
export function memoryDB(){
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('drizzle/0000_race_rooms.sql','utf8'));
 return {prepare(sql){return {bind(...args){
 const st=db.prepare(sql);
 return {async first(){return st.get(...args)},async run(){return {meta:st.run(...args)}}};
 }}}};
}

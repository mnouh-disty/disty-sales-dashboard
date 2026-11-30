import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {onRequest} from '../functions/api/channel-profitability-settings.js';

function memoryDb(){
 const sqlite=new DatabaseSync(':memory:');
 return {prepare(sql){const stmt=sqlite.prepare(sql);let args=[];const query={bind(...values){args=values;return query;},async first(){return stmt.get(...args)||null;},async run(){const result=stmt.run(...args);return {meta:{changes:Number(result.changes)}};}};return query;}};
}
const call=(db,method='GET',body=null,role='admin')=>onRequest({request:new Request('https://dashboard.example/api/channel-profitability-settings',{method,headers:body?{'content-type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined}),env:{USERS_DB:db},data:{user:{id:'owner',role}}});

test('Amazon costs start at explicit zero and administrator edits persist',async()=>{
 const db=memoryDb();
 let response=await call(db),payload=await response.json();
 assert.equal(response.status,200);
 assert.deepEqual(payload.amazonSettings,{handling:0,inbound:0,storage:0});
 response=await call(db,'POST',{channel:'Amazon.sa',settings:{handling:125,inbound:400,storage:50}});
 assert.equal(response.status,200);
 assert.deepEqual((await response.json()).settings,{handling:125,inbound:400,storage:50});
 payload=await (await call(db)).json();
 assert.deepEqual(payload.amazonSettings,{handling:125,inbound:400,storage:50});
});

test('only administrators can edit Amazon costs',async()=>{
 const response=await call(memoryDb(),'POST',{channel:'Amazon.sa',settings:{handling:0,inbound:0,storage:0}},'viewer');
 assert.equal(response.status,403);
});

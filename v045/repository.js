const {repository}=require('../v043/session-repository');
function distributed(pool){return {...repository(pool),
 async issue(proof,replay,t,claims,expires){const db=await pool.connect();let discard=false;try{await db.query('BEGIN');await db.query('INSERT INTO tracker_bootstrap_proofs VALUES($1)',[proof]);await db.query('INSERT INTO tracker_replays VALUES($1)',[replay]);await db.query('INSERT INTO tracker_sessions VALUES($1,$2::jsonb,$3)',[t,JSON.stringify(claims),expires]);await db.query('COMMIT');return true}catch(e){try{await db.query('ROLLBACK')}catch{discard=true}if(e.code==='23505'&&!discard)return false;throw Error('Unavailable')}finally{db.release(discard)}},
 async limit(scope,now,max=120){if(typeof scope!=='string'||scope.length>128||!Number.isSafeInteger(now)||!Number.isSafeInteger(max)||max<1)throw Error('Invalid limit');const r=await pool.query('INSERT INTO tracker_rate_windows VALUES($1,$2,1) ON CONFLICT(scope,bucket) DO UPDATE SET hits=tracker_rate_windows.hits+1 RETURNING hits',[scope,Math.floor(now/60000)]);return r.rows[0].hits<=max}
}}
module.exports={distributed};

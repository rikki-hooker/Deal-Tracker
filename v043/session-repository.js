function repository(pool){return {
 async challenge(d,e){await pool.query('INSERT INTO tracker_challenges VALUES($1,$2)',[d,e])},
 async consume(ch,replay,t,claims,now,expires){const db=await pool.connect();let discard=false;try{await db.query('BEGIN');const r=await db.query('DELETE FROM tracker_challenges WHERE digest=$1 AND expires>$2 RETURNING digest',[ch,now]);if(r.rowCount!==1){await db.query('ROLLBACK');return false}await db.query('INSERT INTO tracker_replays VALUES($1)',[replay]);await db.query('INSERT INTO tracker_sessions VALUES($1,$2::jsonb,$3)',[t,JSON.stringify(claims),expires]);await db.query('COMMIT');return true}catch(e){try{await db.query('ROLLBACK')}catch{discard=true}if(e.code==='23505'&&!discard)return false;throw Error('Session unavailable')}finally{db.release(discard)}},
 async lookup(d,now){return (await pool.query('SELECT claims FROM tracker_sessions WHERE digest=$1 AND expires>$2',[d,now])).rows[0]?.claims??null},
 async revoke(d){await pool.query('DELETE FROM tracker_sessions WHERE digest=$1',[d])}
}}
module.exports={repository};

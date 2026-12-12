function stateStore(pool){return {async put(d,s){await pool.query('INSERT INTO tracker_oauth_states VALUES($1,$2,$3::jsonb,$4)',[d,s.binding,JSON.stringify(s.claims),s.expires])},async take(d,b,now){return (await pool.query('DELETE FROM tracker_oauth_states WHERE digest=$1 AND binding=$2 AND expires>$3 RETURNING claims',[d,b,now])).rows[0]??null}}}
module.exports={stateStore};

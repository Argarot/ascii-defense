import assert from 'node:assert/strict';
import test from 'node:test';
import { effective } from './catalog.mjs';
import { heavyLand } from './heavy.mjs';
import { railLine } from './ui/rail-preview.mjs';

test('Railgun preview matches the combat beam, keeps the Core clear and responds to refits', () => {
  const road = [{x:2,y:2},{x:3,y:3},{x:4,y:5},{x:6,y:6},{x:10,y:10},{x:9,y:9}];
  const map = {width:16,sites:[{x:0,y:0}],roads:[road,road]};
  for (const parts of [[],['ghost'],['optic'],['ghost','optic']]) {
    const spec=effective('rail',parts);
    const args=[map,0,spec.range,parts.includes('ghost')];
    const line=railLine(...args);
    assert.equal(railLine(...args),line);
    const t={...line.origin,parts,spec,family:'rail'};
    const enemies=road.slice(0,-1).map(p=>({...p,hp:1}));
    const hits=[];
    heavyLand({enemies,stats:{},visual:false},{t,x:line.axis.dx,y:line.axis.dy},
      (battle,shell,e)=>hits.push({x:e.x,y:e.y}));
    assert.deepEqual(hits,line.chosen);
    assert.equal(hits.length,3+Number(parts.includes('optic'))+Number(parts.includes('ghost')));
  }
});

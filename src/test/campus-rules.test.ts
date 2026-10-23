import {describe,it,expect} from 'vitest';
import {canPublish,adsAllowed,requiresAccount} from '@/lib/campus/data';
describe('Campus Pulse participation rules',()=>{
 it('reserves final publication for editor and administrator roles',()=>{expect(canPublish(['editor'])).toBe(true);expect(canPublish(['admin'])).toBe(true);for(const r of ['class_rep','pro','senate','moderator','student'])expect(canPublish([r])).toBe(false);});
 it('keeps ads out of Lecture Room',()=>{expect(adsAllowed('Lecture Room')).toBe(false);expect(adsAllowed('Campus feed')).toBe(true);});
 it('keeps ads out of anonymous questions',()=>{expect(adsAllowed('Anonymous questions')).toBe(false);});
 for(const action of ['Comment','Vote','Submit','Join room','Anonymous question'])it(`requires an account to ${action.toLowerCase()}`,()=>expect(requiresAccount(action)).toBe(true));
 it('allows public reading',()=>expect(requiresAccount('Read')).toBe(false));
});

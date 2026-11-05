import {describe,it,expect} from 'vitest';
import {canPublish,adsAllowed,requiresAccount,canApproveRoles,topRole} from '@/lib/campus/data';
describe('Campulse participation rules',()=>{
 it('reserves final publication for editor and administrator roles',()=>{expect(canPublish(['editor'])).toBe(true);expect(canPublish(['admin'])).toBe(true);for(const r of ['class_rep','pro','senate','moderator','student'])expect(canPublish([r])).toBe(false);});
 it('keeps ads out of Lecture Room',()=>{expect(adsAllowed('Lecture Room')).toBe(false);expect(adsAllowed('Campus feed')).toBe(true);});
 it('keeps ads out of anonymous questions',()=>{expect(adsAllowed('Anonymous questions')).toBe(false);});
 for(const action of ['Comment','Vote','Submit','Join room','Anonymous question'])it(`requires an account to ${action.toLowerCase()}`,()=>expect(requiresAccount(action)).toBe(true));
 it('lets a role publish once an admin enables it',()=>{expect(canPublish(['class_rep'],['editor'])).toBe(false);expect(canPublish(['class_rep'],['editor','class_rep'])).toBe(true);});
 it('admins publish even when no role is enabled',()=>expect(canPublish(['admin'],[])).toBe(true));
 it('only administrators can approve role applications',()=>{expect(canApproveRoles(['admin'])).toBe(true);for(const r of ['editor','class_rep','pro','senate','moderator'])expect(canApproveRoles([r])).toBe(false);});
 it('shows no badge for unverified students',()=>expect(topRole([])).toBeUndefined());
 it('shows the highest verified role as the badge',()=>expect(topRole([{role:'class_rep'},{role:'editor'}])?.role).toBe('editor'));
 it('allows public reading',()=>expect(requiresAccount('Read')).toBe(false));
});

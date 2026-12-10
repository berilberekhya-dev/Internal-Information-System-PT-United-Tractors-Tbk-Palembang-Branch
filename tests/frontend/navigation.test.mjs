import {test} from 'node:test';
import assert from 'node:assert/strict';
import {portalNavigation} from '../../resources/js/lib/portal-navigation.ts';

const base={capabilities:[],team_ids:[],team_codes:[],is_head:false,st_duty:false,can_manage_feedback:false,role_code:'STAFF'};
const roles={
 staff:{...base},
 cashier:{...base,role_code:'CASHIER',st_duty:true},
 adh:{...base,role_code:'ADH',is_head:true,st_duty:true},
 secretary:{...base,role_code:'SECRETARY'},
 itOfficer:{...base,role_code:'IT_OFFICER',team_ids:[1],team_codes:['IT'],capabilities:['manage_assets','manage_users','manage_information']},
 gaVehicles:{...base,team_ids:[2],team_codes:['GA'],capabilities:['manage_vehicles','view_security']},
 superadmin:{...base,role_code:'SUPERADMIN',capabilities:['manage_users','manage_assets','manage_vehicles','manage_information'],can_manage_feedback:true},
};

for(const [name,user] of Object.entries(roles))for(const approver of [false,true])test(`navigation lists each destination once: ${name}${approver?' + approver':''}`,()=>{
 const {primary,utility,groups}=portalNavigation(user,approver);
 const hrefs=[...primary,...utility,...groups.flatMap(group=>group.links)].map(link=>link.href);
 assert.deepEqual(hrefs.filter((href,i)=>hrefs.indexOf(href)!==i),[]);
 assert.ok(!hrefs.includes('/notification-center'),'unread notifications stay in the header bell and bottom nav');
 assert.deepEqual(groups.map(group=>group.id).filter(id=>!['work','personal','information','admin','account'].includes(id)),[]);
 assert.ok(groups.every(group=>group.links.length>0));
});

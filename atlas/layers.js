// What the layer panel offers and what each point in time can honestly show. No map or page code here.
import {MODE,DEV} from './map.js';
/* [key, name, colour, mark, note, eras]. Eras: n = today, p = past years, f = future. A layer is only offered where a real record exists */
export const GROUPS=[
 ['Transit network','M7 3h10a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM5 11h14M9 21l1-3M15 21l-1-3',[
  ['subway','Subway',MODE.subway,'line','Lines 1, 2 and 4','npf'],['lrt','Light rail',MODE.lrt,'line','Lines 5 and 6','nf'],['streetcar','Streetcar',MODE.streetcar,'line','Toronto','nf'],['go','GO trains',MODE.go,'line','Seven lines','nf'],['bus','GO buses',MODE.bus,'dash','','nf'],['brt','Bus rapid transit',MODE.brt,'line','Busways and Viva lanes','nf'],['plan','Lines being built or planned',MODE.lrt,'dash','Not open yet','nf']]],
 ['Development','M4 21V9l6-4v16M10 21h10V11l-10-3M14 14h2M14 17h2',[
  ['F','Completed',DEV.F,'dot','','npf'],['C','Under construction',DEV.C,'dot','','nf'],['A','Approved',DEV.A,'dot','','nf'],['P','Proposed',DEV.P,'dot','Not approved','nf'],['files','Planning applications',DEV.files,'dot','Toronto, York, Brampton, Oakville','n'],['spots','Major public projects','#ffd166','dot','','nf']]],
 ['Urban data','M4 20V10M10 20V4M16 20v-7M21 20H3',[
  ['pop','Population density','#8556ea','area','','n'],['heights','Building heights','#4fa8f5','area','16 m and up','n'],['landuse','Land use','#8a7a4a','area','','n'],['jobs','Employment density','#ec8a2c','area','Parts of Toronto','n'],['res','Residential density','#1ba3b5','area','','n'],['built','Homes built by then','#dc9a35','area','','p']]],
 ['Environment','M12 21v-7M12 14c-5 0-7-3-7-6s3-5 7-5 7 2 7 5-2 6-7 6z',[
  ['parks','Parks and green space','#3f9c4b','area','','nf'],['ravines','Ravines','#1f8a6b','area','Toronto','nf'],['waterway','Rivers and creeks','#3fa9d6','line','','nf'],['cons','Conservation areas','#a3c94a','area','','nf']]],
 ['Boundaries','M4 5l6-2 5 3 5-2v14l-5 3-6-3-5 2zM10 3v15M15 6v15',[
  ['region','Regions','#ffffff','line','','npf'],['muni','Municipalities','#ffffff','dash','Census subdivisions','npf'],['hood','Neighbourhoods','#dfe8f7','line','Toronto’s 158','npf'],['tract','Census tracts','#b9a6e8','line','Zoom in to see them','npf']]]];
export const ITEM=Object.fromEntries(GROUPS.flatMap(g=>g[2]).map(i=>[i[0],i]));
// These three colour the same census shapes, so only one can show at a time
export const SAME=['pop','res','built'];
export const START={n:['subway','lrt','streetcar','go','pop','region','muni'],p:['subway','F','built','region','muni'],f:['subway','lrt','streetcar','go','plan','C','A','P','region','muni']};

/* Points in time. photo: the newest City of Toronto aerial set taken by then. built: census building-age cut. pop: which figure we have */
export const STOPS_T=[
 {y:1900,t:'We have no mapped record for 1900. The borders are today’s, shown only for orientation.'},
 {y:1940,photo:1939,t:'Aerial photos of Toronto from 1939. They do not cover the whole city. Nothing else we have goes back this far.'},
 {y:1960,photo:1954,built:1960,t:'Aerial photos of Toronto from 1954, the subway of 1960, and today’s homes that were already standing.'},
 {y:1970,photo:1965,pop:['Toronto, 1971 census',2089729],t:'Aerial photos of Toronto from 1965 and the subway of 1970.'},
 {y:1980,photo:1978,built:1980,pop:['Toronto, 1981 census',2137395],t:'Aerial photos of Toronto from 1978, the subway of 1980, and today’s homes that were already standing.'},
 {y:2000,photo:1999,built:2000,est:2001,t:'Aerial photos of Toronto from 1999, the subway of 2000, and today’s homes that were already standing.'},
 {y:2012,photo:2012,built:2012,to:2010,est:2012,t:'Aerial photos of Toronto from 2012 and the subway of that year. The building ages run to the end of 2010.'},
 {y:2026,est:2025,now:1,t:'Today. The population colours come from the 2021 census.'},
 {y:2050,proj:2050,t:'A scenario, not a forecast by us. It shows lines being built or planned and tracked projects. Most have no confirmed date, and some may never be built.'}];
export const era=y=>y<2026?'p':y>2026?'f':'n';

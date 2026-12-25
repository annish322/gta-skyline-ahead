// 3D districts. Building shapes: city3d.json for downtown, city/<id>.json for the rest (OpenStreetMap and Microsoft footprints, through Overture Maps).
// o = local origin, b = area covered, hoods = neighbourhoods it holds, rot = direction of the street grid in degrees
export const DISTRICTS=[
{id:'downtown',n:'Downtown Toronto',c:'Toronto',o:[43.6532,-79.3832],b:[[43.6375,-79.4015],[43.676,-79.345]],hoods:['south','fin','ent','cityplace','yonge','bloor','east','eb','cw','disc','cork'],rot:17},
{id:"midtown",n:"Midtown Toronto",c:"Toronto",o:[43.70058,-79.38836],b:[[43.6817,-79.4077],[43.7194,-79.369]],hoods:["mid","dav"],rot:16},
{id:"northyork",n:"North York Centre",c:"Toronto",o:[43.76932,-79.41034],b:[[43.7525,-79.4258],[43.7861,-79.3948]],hoods:["ny"],rot:17},
{id:"donmills",n:"Don Mills and Sheppard East",c:"Toronto",o:[43.7741,-79.33535],b:[[43.7625,-79.3578],[43.7857,-79.3129]],hoods:["dm"],rot:17},
{id:"flemingdon",n:"Flemingdon Park",c:"Toronto",o:[43.71688,-79.33239],b:[[43.7079,-79.3452],[43.7258,-79.3196]],hoods:["fl"],rot:18},
{id:"scarborough",n:"Scarborough City Centre",c:"Toronto",o:[43.77698,-79.25492],b:[[43.7659,-79.2696],[43.7881,-79.2403]],hoods:["sc"],rot:16},
{id:"goldenmile",n:"Golden Mile and central Scarborough",c:"Toronto",o:[43.7506,-79.2565],b:[[43.7205,-79.2977],[43.7807,-79.2153]],hoods:["gm"],rot:17},
{id:"humberbay",n:"Humber Bay Shores and Mimico",c:"Toronto",o:[43.62152,-79.48871],b:[[43.6099,-79.5084],[43.6332,-79.469]],hoods:["hb"],rot:17},
{id:"etobicoke",n:"Etobicoke Centre and The Queensway",c:"Toronto",o:[43.6341,-79.52898],b:[[43.6138,-79.5522],[43.6544,-79.5058]],hoods:["ec","qw"],rot:17},
{id:"westend",n:"Junction, High Park and Mount Dennis",c:"Toronto",o:[43.6712,-79.47164],b:[[43.6479,-79.4993],[43.6945,-79.444]],hoods:["we"],rot:17},
{id:"downsview",n:"Downsview",c:"Toronto",o:[43.7495,-79.48],b:[[43.7423,-79.4897],[43.7567,-79.4703]],hoods:["dv"],rot:17},
{id:"mississauga",n:"Mississauga City Centre and Cooksville",c:"Mississauga",o:[43.5901,-79.63023],b:[[43.5652,-79.6653],[43.615,-79.5952]],hoods:["mcc","cook"],rot:50},
{id:"vaughan",n:"Vaughan Metropolitan Centre",c:"Vaughan",o:[43.79694,-79.53431],b:[[43.7829,-79.558],[43.811,-79.5106]],hoods:["vmc","vw"],rot:16},
{id:"concord",n:"Concord",c:"Vaughan",o:[43.80526,-79.46686],b:[[43.7978,-79.4912],[43.8127,-79.4425]],hoods:["vc"],rot:17},
{id:"markham",n:"Markham Centre and Milliken",c:"Markham",o:[43.83829,-79.3252],b:[[43.8182,-79.3587],[43.8584,-79.2917]],hoods:["mc","mi"],rot:18},
{id:"mountjoy",n:"Mount Joy, Markham",c:"Markham",o:[43.89983,-79.26391],b:[[43.8912,-79.2739],[43.9085,-79.2539]],hoods:["mk"],rot:10},
{id:"yongenorth",n:"Yonge Street: Steeles to Highway 7",c:"Vaughan, Markham and Richmond Hill",o:[43.82173,-79.40484],b:[[43.7916,-79.4376],[43.8519,-79.3721]],hoods:["vt","mt","rt","rl","ml"],rot:17},
{id:"richmondhill",n:"Yonge Street, Richmond Hill",c:"Richmond Hill",o:[43.876,-79.43153],b:[[43.8488,-79.4533],[43.9032,-79.4097]],hoods:["ry"],rot:16},
{id:"brampton",n:"Downtown Brampton and Queen Street",c:"Brampton",o:[43.70154,-79.73734],b:[[43.6768,-79.7734],[43.7263,-79.7012]],hoods:["bdt"],rot:44},
{id:"bramptonsouth",n:"Steeles and Hurontario, Brampton",c:"Brampton",o:[43.65992,-79.73999],b:[[43.6467,-79.7561],[43.6731,-79.7239]],hoods:["bst"],rot:51},
{id:"heritage",n:"Heritage Heights, Brampton",c:"Brampton",o:[43.668,-79.8425],b:[[43.6608,-79.8522],[43.6752,-79.8328]],hoods:["hh"],rot:45},
{id:"pickering",n:"Downtown Pickering",c:"Pickering",o:[43.83002,-79.08808],b:[[43.8218,-79.1076],[43.8382,-79.0686]],hoods:["pk"],rot:17},
{id:"ajax",n:"Ajax GO area",c:"Ajax",o:[43.84189,-79.03716],b:[[43.8347,-79.0469],[43.8491,-79.0274]],hoods:["aj"],rot:17},
{id:"whitby",n:"Whitby GO area",c:"Whitby",o:[43.86251,-78.9356],b:[[43.8553,-78.9453],[43.8697,-78.9259]],hoods:["wh"],rot:17},
{id:"oakville",n:"Midtown Oakville",c:"Oakville",o:[43.45485,-79.68545],b:[[43.4468,-79.6958],[43.4629,-79.6751]],hoods:["ok"],rot:52},
{id:"burlington",n:"Aldershot, Burlington",c:"Burlington",o:[43.31159,-79.85467],b:[[43.3044,-79.8644],[43.3188,-79.8449]],hoods:["bu"],rot:46}
];
export const districtOf=t=>DISTRICTS.find(d=>d.hoods.includes(t.hood));

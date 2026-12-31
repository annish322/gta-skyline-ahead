// Planning status: one list of stages for every municipality, and the written rule that puts each municipal wording into it.
// The ingest, the site and the methodology page all read this file, so the rule that is shown is the rule that is used.
// code: [label, what it means, map colour key]
export const STATUS={
 PR:['Proposed','A published plan with no municipal file matched to it','P'],
 SU:['Submitted','An application is in, and review has not started or is not recorded','P'],
 RV:['Under review','The municipality is assessing it, or it is under appeal','P'],
 RC:['Recommended for approval','Staff have recommended approval and council has not decided','P'],
 AP:['Approved','At least one planning approval is on record. It does not mean building has started','A'],
 CO:['Under construction','The source says construction is under way','C'],
 FI:['Completed','The source lists it as built','F'],
 WD:['Withdrawn or refused','The source says the application was withdrawn or refused','X'],
 UN:['Status unclear','The source wording does not say where the file stands','X']};
export const STAGES=Object.keys(STATUS),label=s=>STATUS[s]?.[0]||'Not available',colour=s=>STATUS[s]?.[2]||'X';
export const OPEN=['PR','SU','RV','RC','AP','CO'],UNDECIDED=['PR','SU','RV','RC'];
// Per source: [test on the municipal wording, our stage, why]. The first match wins; no match is "Status unclear".
export const RULES={
 pipeline:[[/^Under Review$/i,'RV','City pipeline: application not yet approved'],[/^Active$/i,'AP','City pipeline: at least one approval, not built. The City does not separate approved, permit and building stages here'],[/^Built$/i,'FI','City pipeline: built']],
 torontoApps:[[/^Refused/i,'WD','Refused'],[/^Application Received/i,'SU','Received'],[/^NOAC Issued/i,'RV','Notice of approval conditions sent; conditions are still open'],[/^(Under Review|Circulated)/i,'RV','In review'],[/Appeal (Received|Dismissed)|OMB Appeal/i,'RV','Before or after a tribunal, with no recorded approval'],[/Approved|Final Approval|Amend Drft/i,'AP','Council, tribunal, draft plan or final approval']],
 york:[[/Withdrawn/i,'WD','Withdrawn'],[/^Finalization: Construction/i,'CO','York Region records the file at its construction step'],[/^Finalization: (Appeal Period|Draft Approved|In Force|Part in Force|Security)/i,'AP','Decision made, or securities being released'],[/^Intake/i,'SU','Being taken in'],[/^(Review|Approvals)/i,'RV','In review, or waiting for a sign-off that has not been given']],
 brampton:[[/Withdrawn|Refused/i,'WD','Withdrawn or refused'],[/^(Submitted|Application Complete|Deemed Complete|Incomplete)/i,'SU','Received'],[/Review|Appeal$|Agreement/i,'RV','In review, under appeal, or agreement not signed'],[/Approved|Registration|^Registered|Condition Clearance/i,'AP','Approved, or registering an approved plan'],[/^Substantially Complete/i,'AP','Site plan stage after approval. The dataset does not define it further']],
 oakville:[[/Refused|Withdrawn/i,'WD','Withdrawn or refused'],[/^Open/i,'SU','Open file'],[/^(In Circulation|Public Meeting|Appealed)/i,'RV','In review or under appeal'],[/Approv|Clearing Conditions/i,'AP','Council, tribunal, draft or final approval'],[/^Closed \(approval date on file\)/i,'AP','Closed, with an approval date recorded']]};
export const classify=(source,raw)=>{const w=(raw||'').trim(),r=RULES[source]?.find(([t])=>t.test(w));return r?r[1]:'UN'};
// A site can hold several applications. The furthest stage wins, except that a finished or refused file never hides a newer open one.
const RANK={CO:6,AP:5,RC:4,RV:3,SU:2,FI:1,WD:0,UN:-1};
export const furthest=L=>[...L].sort((a,b)=>RANK[b]-RANK[a])[0]||'UN';

// Architects, styles and outside materials of finished towers, by tower id. data.js adds these to TOWERS.
// Every entry was read in the named Wikipedia article. Leave a part empty when the article does not say: [architects, style, outside, article]
const M=['Ludwig Mies van der Rohe; John B. Parkin; Bregman + Hamann','International Style','Bronze-tinted glass and black-painted steel','Toronto-Dominion_Centre'],BROOK=['Bregman + Hamann; Skidmore, Owings & Merrill','Postmodern','','Brookfield_Place_(Toronto)'],CIBC=['WilkinsonEyre; Adamson Associates','Neo-futurism','','CIBC_Square'],MAPLE=['KPMB; Page + Steele','','','Maple_Leaf_Square'],ABS=['MAD Studio; Burka Architects','','','Absolute_World'],MCITY=['CORE Architects','','','M_City_Condominiums'];
export const ARCH={
fcp:['B+H Architects; Edward Durell Stone','','White marble at first, replaced by glass','First_Canadian_Place'],
scotia:['WZMH Architects','Postmodern','Red granite','Scotia_Plaza'],
aura:['Graziani + Corazza Architects','','','Aura_(Toronto)'],
'td-canada-trust':BROOK,'bay-wellington':BROOK,
'one-bloor-east':['Hariri Pontarini Architects','','','One_Bloor'],
'cibc-1':CIBC,'cibc-2':CIBC,
'commerce-west':['I. M. Pei & Partners; Page + Steele','International Style','Glass and stainless steel','Commerce_Court'],
'td-terrace':['Adrian Smith + Gordon Gill','','','TD_Terrace'],
'td-bank':M,'td-north-tower':M,
'bay-adelaide':['WZMH Architects','','','Bay_Adelaide_Centre'],'bay-adelaide-centre-east':['KPMB; Adamson Associates','','','Bay_Adelaide_Centre'],
'shangri-la':['James K. M. Cheng; Hariri Pontarini Architects','','','Shangri-La_Toronto'],
ritz:['Kohn Pedersen Fox; Page + Steele','','','Ritz-Carlton_Toronto'],
'l-tower':['Daniel Libeskind','','','L_Tower'],
'four-seasons':['architects—Alliance','','','Four_Seasons_Hotel_and_Residences_Toronto'],
'ten-york':['Wallman Architects','','','Ten_York'],
m1:MCITY,m2:MCITY,
'rbc-centre':['Kohn Pedersen Fox; Bregman + Hamann; Sweeny Sterling Finlayson','','','RBC_Centre'],
'royal-bank-plaza-south':['WZMH Architects','','Gold-tinted glass','Royal_Bank_Plaza'],
'maple-leaf-square-north-tower':MAPLE,'maple-leaf-square-south-tower':MAPLE,
'absolute-south':ABS,'absolute-north':ABS,
'st-regis':['Zeidler','Postmodern','Steel, glass and stone','The_St._Regis_Toronto']};

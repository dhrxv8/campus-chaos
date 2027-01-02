// Ground of the Old Main lawn, measured from public-domain USDA NAIP 2025 photography: brick walks (4),
// lawns (1) and planted beds (2). Drawn with straight edges over the mapped paths.
import {mall} from './additions.js'
import {sites} from './levels.js'
const slab=(a,b,c,d,kind=8)=>[kind,[[a,b],[c,b],[c,d],[a,d]]]
// Both diagonals of stripes, w wide and pitch apart, cut to a convex outline.
function lattice(clip,pitch,w){
 const area=clip.reduce((a,p,i)=>{const q=clip[(i+1)%clip.length];return a+p[0]*q[1]-q[0]*p[1]},0),turn=Math.sign(area)
 const cut=ring=>clip.reduce((r,a,i)=>{
  const b=clip[(i+1)%clip.length],side=p=>turn*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])),out=[]
  r.forEach((p,j)=>{const q=r[(j+1)%r.length],u=side(p),v=side(q);if(u>=0)out.push(p);if(u*v<0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}})
  return out
 },ring)
 const h=Math.SQRT1_2,mid=clip.reduce((a,p)=>[a[0]+p[0]/clip.length,a[1]+p[1]/clip.length],[0,0]),out=[]
 for(const s of[1,-1]){
  const at=(c,t)=>[c*h+t*h,s*(c*h-t*h)],across=clip.map(p=>(p[0]+s*p[1])*h),along=(mid[0]-s*mid[1])*h
  for(let c=Math.ceil(Math.min(...across)/pitch)*pitch;c<Math.max(...across);c+=pitch){
   const r=cut([at(c-w/2,along-20),at(c+w/2,along-20),at(c+w/2,along+20),at(c-w/2,along+20)])
   if(r.length>2)out.push(r)
  }
 }
 return out
}
// Bare, kerbed islands down the middle of Mill Avenue, south to north.
export const millIslands=[
 [[451.2,874],[451.7,874],[451.7,879.4],[452.1,880.3],[452.8,883],[453.7,885.7],[454.3,887.5],[454.6,890.2],[454.7,893.8],[454.8,899.2],[455,902.8],[455.3,908.2],[455.4,912],[455,912],[454.9,908.2],[454.7,904.6],[454.3,901.9],[453.2,899.2],[452.1,896.5],[451.6,893.8],[451.4,891.3],[451.2,879.4]],
 [[451.5,717],[452.3,717],[452.5,726.4],[453.5,731],[453.5,747],[451.6,747],[451.6,726.4]],
 [[451.3,639.7],[451.8,639.7],[452.1,644.4],[454.2,653.8],[451.6,653.8],[451.4,644.4]],
 [[451.2,580],[451.7,580],[451.7,597],[452.4,597],[453.5,601.5],[453.7,626.7],[451.4,626.7],[451.2,600]],
 [[450.8,489],[453,486.3],[453,493.8]],
 [[450.7,448],[453,448],[453.05,470],[452.2,480],[451.2,484.8],[450.7,484.8]],
]
export const plazas=[
 // Mill Avenue: red brick pavements on both sides, and the brick crossing with pale rings at 5th Street.
 ...[[441.7,570,445.6,606],[442.5,606,445.6,626],[444,640,445.6,691],[440.2,711.5,445.6,733],[443.7,733,445.6,771.5],[443.3,788,445.6,848],[458.5,570,461.8,627],[458.5,633,461.9,691],[458.5,712,463.5,770],[458.5,788,462.7,850]].map(([a,b,c,d])=>[4,[[a,b],[c,b],[c,d],[a,d]]]),
 [4,[[445.9,693.2],[458.3,693.2],[458.3,707.2],[445.9,707.2]]],
 ...[[5.3,4.9],[2.6,2.25]].flatMap(([o,i])=>Array.from({length:16},(_,k)=>{const a=k*Math.PI/8,b=a+Math.PI/8,p=(r,t)=>[452.1+r*Math.cos(t),700.2+r*Math.sin(t)];return[5,[p(o,a),p(o,(a+b)/2),p(o,b),p(i,b),p(i,(a+b)/2),p(i,a)]]})),
 // University Drive to 7th Street, and the corner plaza: red brick crossed by two sets of cream
 // stripes, then the bare building lot behind the east pavement (USGS aerial, September 2023).
 [4,[[441.8,866],[446.2,866],[446,902],[445.5,902.6],[444.4,904.2],[444,906.2],[443.9,926],[441.8,926]]],
 [4,[[458.5,866],[462.8,866],[464,935],[460.3,935],[460.4,908],[458.7,879]]],
 [4,[[423,933.2],[427.7,928.5],[433,929.7],[436.8,932.2],[440.6,928.8],[443.1,925.3],[443.9,925.3],[443.9,937.4],[442.7,939.6],[423,939.6]]],
 ...lattice([[426.8,929.4],[443.5,926.1],[443.5,937.3],[442.6,938.9],[430,938.9],[426.8,934]],2.35,.4).map(r=>[5,r]),
 [3,[[463,873.5],[475,880],[485,883],[485,892],[463,892]]],
 // The two bare lots north of 3rd Street.
 [3,[[419,449.5],[441,449.5],[441,486],[419,486]]],
 [3,[[461.5,473],[489,473],[489,498],[461.5,498]]],
 ...millIslands.map(r=>[3,r]),
 // Hassayampa: bare tan ground under the trees beside the tracks, then pale paving along Mohave Hall.
 [3,[[1042,1356.2],[1053.3,1344.3],[1064,1336.7],[1070.5,1337],[1071,1346],[1076.7,1360.3],[1060.4,1361.2],[1048.3,1359.8]]],
 [5,[[1040,1357.5],[1042,1356.2],[1048.3,1359.8],[1060.4,1361.2],[1076.7,1360.3],[1078.3,1362],[1078.3,1368],[1037.5,1368]]],
 // The palm lawn between Hassayampa and Barrett, cut by a diagonal brick path.
 [1,[[1089.8,1367.4],[1113.6,1367.4],[1113.6,1387],[1089.8,1387]]],
 [4,[[1087.6,1364.6],[1089,1363.8],[1106,1387.6],[1104.2,1387.6]]],
 // W. P. Carey courts: concrete paving, and the palm bed below the C Wing.
 [5,[[784.8,1297],[803,1297],[810.6,1304],[793.5,1320.7],[810.8,1337.6],[806,1344],[784.8,1344]]],
 [2,[[829,1322],[828.4,1330],[823,1336.6],[815,1340.6],[811.2,1338.2]]],
 // McCord Hall: gravel garden of grasses between the curved wall and the palm walk, cut by a diagonal path.
 [2,[[870,1290],[874.6,1290],[874.6,1306],[870.3,1313],[863.1,1325],[856.5,1336],[854.8,1333],[858.5,1328.8],[862,1324.3],[864.8,1319.6],[866.5,1315.3],[868.1,1311],[869.3,1305.6],[869.7,1300.8],[869.3,1295.5]]],
 [2,[[874.6,1310],[874.6,1337],[860,1337],[865,1328.5],[872.4,1316]]],
 // Brick path from the Vista del Sol towers past the gold dome.
 [4,[[1084.4,1500.8],[1087.0,1508.3],[1089.0,1514.3],[1091.2,1520.4],[1093.6,1527.4],[1096.0,1533.4],[1098.0,1538.9],[1100.4,1543.9],[1102.0,1549.3],[1104.0,1548.7],[1102.4,1543.1],[1100.0,1538.1],[1098.0,1532.6],[1095.6,1526.6],[1093.2,1519.6],[1091.0,1513.7],[1089.0,1507.7],[1086.4,1500.2]]],
 // Lawn between Palm Walk and the brick block to its west, on both sides of the door, from the 2025 photo.
 [1,[[870.9,1067.6],[873.9,1067.6],[873.9,1078.6],[870.9,1078.6]]],
 [1,[[870.9,1082],[873.9,1082],[873.9,1099],[870.9,1099]]],
 // Tooker House: brick terrace with a round stage, the lawn between the Palo Verde domes and its flower hedge.
 [4,[[859,882.2],[867.2,877.7],[872.4,878.8],[885,878.8],[885,885.7],[876.2,886.3],[865.5,886.3],[857.7,886.3]]],
 [1,[[857.5,887.3],[865.5,887.3],[866.9,888.9],[868.6,890],[870.9,890.3],[873.1,890],[874.8,888.9],[876.2,887.3],[884.3,887.3],[885.7,890.4],[886.7,894.5],[887,898.5],[886.6,902.6],[885.2,906.7],[883,909.9],[879.2,912.6],[875.4,914],[872.7,916.6],[870,916.8],[866.2,915.8],[862.1,912.9],[859,909.1],[857,905.1],[855.8,901],[855.5,897.7],[855.7,893.6],[856.4,890.4]]],
 [5,[[865.5,887.3],[866.1,883.9],[875.8,883.9],[876.2,887.3],[874.8,888.9],[873.1,890],[870.9,890.3],[868.6,890],[866.9,888.9]]],
 [2,[[855.8,901],[857,905.1],[859,909.1],[862.1,912.9],[866.2,915.8],[870,916.8],[870,915.9],[866.5,915],[862.6,912.2],[859.7,908.6],[857.8,904.8],[856.7,900.9]]],
 [2,[[887,898.5],[886.6,902.6],[885.2,906.7],[883,909.9],[879.2,912.6],[878.7,911.9],[882.3,909.4],[884.4,906.3],[885.7,902.5],[886.1,898.6]]],
 // Health building: planted beds along the Palm Walk side and around the corner porch.
 [2,[[871.3,985],[874,985],[874,1012],[871.3,1012]]],
 [2,[[863,1009.6],[871.3,1009.6],[871.3,1012],[863,1012]]],
 // McCord Hall court: pale concrete between the two curved wings.
 [5,[[826,1303.5],[838,1302],[846,1298.2],[853,1292.4],[857,1291.8],[858,1302],[855.5,1311],[851.7,1317.6],[845.6,1324.7],[840,1328],[829,1331]]],
 [4,[[778.4,957.4],[826.2,957.4],[826.2,1003.2],[778.4,1003.2]]],
 [4,[[790.2,1003],[812.9,1003],[812.9,1027.4],[790.2,1027.4]]],
 [1,[[784.04,957.42],[789.58,957.42],[789.58,961.73],[784.04,959.78]]],
 [1,[[784.04,962.22],[789.58,963.75],[789.58,972.3],[784.04,973.9]]],
 [1,[[784.04,976.13],[789.58,974.39],[789.58,1001.03],[784.04,1001.03]]],
 [1,[[814.96,957.42],[820.32,957.42],[820.32,959.99],[814.96,961.66]]],
 [1,[[814.96,963.61],[820.32,962.22],[820.32,973.56],[814.96,971.96]]],
 [1,[[814.96,974.39],[820.32,975.78],[820.32,1001.03],[814.96,1001.03]]],
 [2,[[780.07,961.17],[783.87,962.22],[783.87,973.9],[780.07,974.74]]],
 [2,[[780.07,976.82],[783.87,975.78],[783.86,1001.03],[780.07,1001.03]]],
 [2,[[820.61,961.87],[824.17,960.83],[824.17,974.95],[820.61,973.69]]],
 [2,[[820.61,975.78],[824.17,976.82],[824.17,1001.03],[820.6,1001.03]]],
 [2,[[820.61,957.42],[825.16,957.42],[820.61,959.78]]],
 [2,[[780.54,957.42],[783.87,957.42],[783.87,959.23]]],
 [1,[[794.13,957.42],[810.29,957.42],[810.29,963.61],[802.24,965.83],[794.13,963.61]]],
 [2,[[794.25,965.21],[799.96,967.09],[799.96,968.83],[794.25,970.56]]],
 [2,[[810.17,965.21],[804.63,967.09],[804.63,968.83],[810.17,970.56]]],
 [1,[[794.13,972.16],[802.24,970.22],[810.29,972.16],[810.29,995.19],[810.22,995.95],[809.99,996.68],[809.63,997.36],[809.15,997.95],[808.56,998.43],[807.88,998.79],[807.15,999.02],[806.39,999.09],[798.03,999.09],[797.27,999.02],[796.54,998.79],[795.86,998.43],[795.27,997.95],[794.79,997.36],[794.43,996.68],[794.2,995.95],[794.13,995.19]]],
 // Old Main's edges, compared with the USGS aerial photo of September 2023: the wide pale pavement along
 // University Drive and its planter, the brick walks that cross the side lawns (drawn as concrete before),
 // the planting beside them, and the brick terrace on the south side. The planting is gravel (3): a bed (2)
 // there would add desert plants, about 150,000 triangles in a view of the lawn.
 [9,[[757,953.6],[778,953.6],[788,951.4],[817,951.4],[822,953.5],[826,953.8],[826,957.4],[757,957.6]]],
 slab(795.2,952.6,807.2,954.4,3),
 [4,[[754,964.3],[774.8,976.8],[778.4,975.6],[779.8,975.6],[779.8,981.2],[775.6,980.2],[769.6,977.8],[754,966.7]]],
 [3,[[754,967.4],[769.6,978],[765.6,979.8],[754,975]]],
 [3,[[757.6,958.2],[760.2,958.2],[760.2,967],[757.6,965.4]]],
 [1,[[760.3,958],[771,958],[778.3,960.4],[778.3,975.4],[774.6,976.8],[760.3,967.2]]],
 [4,[[771.2,957.6],[774,957.6],[781.2,960],[780,961.8],[778.4,961]]],
 [4,[[826.2,959.6],[831.6,957.2],[832,958.6],[826.2,961.2]]],
 slab(826.2,966.6,836.6,968.2,4),slab(826.2,975,829,979.2,4),slab(833.4,968.4,836.4,1000,3),
 slab(806.2,1048.4,820.4,1056.8,4),
 // Palm Walk, from the same photo: the eight-sided plaza and the lawn where it meets Tyler Mall, the marked
 // crossing of the street by the fitness complex, and the sandy ground that was traced as brick south-west of it.
 [9,[[869.7,1058.4],[869.7,1053.9],[871.7,1049.8],[875.6,1047.9],[878,1047.9],[883,1052.6],[884.2,1058.4]]],
 [1,[[884.8,1057.4],[884.2,1055],[888,1051.8],[902.6,1051.8],[902.6,1057.4]]],
 [9,[[864.5,1255],[877,1255],[877,1262.4],[864.5,1262.4]]],
 [9,[[869,1266.5],[877,1262.3],[880.8,1262.3],[880.8,1266.5]]],
 [3,[[856,1342.5],[874,1345],[874,1351.5],[856,1350]]],
 // Cady Mall: the dark paved court with its planter beside the hall north of Old Main's west side, and the
 // round brick paving and two planters where it crosses Tyler Mall.
 [5,[[737.5,964],[752.7,964],[752.7,973],[748,973],[748,976.7],[745.8,976.7],[745.8,982.2],[737.5,982.2]]],
 slab(742.4,973,748,976.7,3),
 [4,Array.from({length:24},(_,i)=>[745+6*Math.cos(i*Math.PI/12),1059.4+3.1*Math.sin(i*Math.PI/12)])],
 [3,[[741.2,1056.6],[743.5,1055.3],[746.6,1055.2],[746.9,1056.8],[744,1056.9],[742,1058.3]]],
 [3,[[742.2,1062.4],[744.4,1061.8],[744.8,1067.6],[742.8,1067.8]]],
 // The sandy granite court north of Orange Mall, with its two rows of trees, drawn as lawn, brick
 // and paving. It is one surface from the palm court to the service lane.
 [3,[[833.5,1193.8],[836.8,1193.8],[836.8,1185],[865,1185],[865,1201.8],[833.5,1201.8]]],
 // The curbed planting south of Hayden Library's west court, drawn as paving and brick.
 [3,[[720.4,1174.8],[727,1174.6],[729.8,1175.6],[730.8,1178.8],[726.5,1180],[720.4,1178.8]]],
 // Pale paving south of Hayden Library's west court, traced as brick. The strip east of the court lies in the
 // library's shadow in the photo, so it is left as it was.
 [8,[[718.5,1170.6],[739.6,1170.6],[739.6,1181],[731,1181],[730.8,1178.8],[729.8,1175.6],[727,1174.6],[720.4,1174.8],[718.5,1174.8]]],
 // South of the stadium: the red brick forecourt of the south building, drawn as pale paving, and the lawn
 // east of it. The white strip across the forecourt is left alone: the 2020 lidar has nothing standing there.
 // The walk from the stadium back to Palm Walk: the brick promenade under Tooker House with its planting,
 // terrace bay and slab end, and the paving at the foot of the University Drive bridge.
 [4,[[855.6,879.2],[885.6,879.2],[885.6,886],[855.6,886]]],
 [4,[[866.4,886],[867,888],[868.5,889.6],[871,890.2],[873.8,889.6],[875.4,888],[876,886]]],
 [2,[[866.8,879.6],[878.4,879.6],[878.4,882.4],[866.8,882.4]]],
 slab(885.6,879.2,908,886,9),
 [5,[[872.2,916.1],[876.2,913],[880.7,916.1],[882,919.2],[879.8,921],[873.6,920.6]]],
 [4,[[846,725.4],[850.1,725.7],[859.7,728.8],[866.6,730.2],[872.1,730.9],[881.7,730.5],[881.7,733],[879.6,733.3],[879.3,735.3],[880.3,736.8],[877.9,746],[872.7,743.6],[866.6,742.4],[861.8,735.6],[846,730.4]]],
 [1,[[904.8,727.6],[907.4,727.1],[924.9,730.9],[929.5,736.1],[925.4,738.9],[921,737.9],[917.1,734.5],[913,739],[918.9,743.3],[914,755],[898.9,752.3],[902.2,738.4],[902.7,736.6],[909.5,737.2],[910.5,734],[903.8,732.4]]],
 // Four lawns round the fountain, from the reflectance of the laser survey: the corner by the fountain follows the brick circle.
 ...[[792.7,1003.1,800.75,1013.75],[811.1,1003.1,803.05,1013.75],[792.7,1024.4,800.9,1015.95],[811.1,1024.4,803.1,1015.95]].map(([x,z,u,v])=>{const cx=802,cz=1015.72,r=4.9,a=Math.sign(u-cx),b=Math.sign(v-cz),A=Math.asin(Math.abs(u-cx)/r),B=Math.acos(Math.abs(v-cz)/r)
  return[1,[[x,z],[u,z],...Array.from({length:9},(_,i)=>{const t=A+(B-A)*i/8;return[cx+a*r*Math.sin(t),cz+b*r*Math.cos(t)]}),[x,v]]]}),
 [1,[[813.3,1003.22],[820.4,1003.22],[820.4,1014],[813.3,1014]]],
 [1,[[813.3,1015.6],[820,1015.6],[820,1022.8],[813.3,1022.8]]]
 // Greek Village, June 2025 aerial and November 2025 street photos: planted strips outside the walls.
,[2,[[1257.2,1137.5],[1260.6,1137.5],[1260.6,1199.8],[1257.2,1199.8]]],
 [2,[[1303.9,1136.8],[1346,1182.4],[1348,1180.6],[1305.9,1135]]],
 [2,[[1256.6,1101],[1260,1101],[1259.8,1127],[1256.6,1127]]],
 // Institute of Religion: lawns framed by hedges, and planted ground in front of the east pavilion.
 [2,[[1080.6,1151.6],[1093.5,1151.6],[1093.5,1160.2],[1080.6,1160.2]]],
 [1,[[1082,1152.6],[1091.6,1152.6],[1091.6,1156.6],[1082,1156.6]]],
 [2,[[1088.4,1161.6],[1093.5,1161.6],[1093.5,1171.8],[1088.4,1171.8]]],
 [2,[[1080.6,1173.2],[1093.5,1173.2],[1093.5,1181.4],[1080.6,1181.4]]],
 [1,[[1083,1174.6],[1091.8,1174.6],[1091.8,1179.2],[1083,1179.2]]],
 [2,[[1034.4,1174.6],[1044.8,1174.6],[1044.8,1181.4],[1034.4,1181.4]]],
 [1,[[1034.6,1175.4],[1043,1175.4],[1043,1179.4],[1034.6,1179.4]]],
 [2,[[1046,1179],[1059.6,1179],[1059.6,1182.4],[1046,1182.4]]],
 [2,[[1066.4,1179],[1080,1179],[1080,1182.4],[1066.4,1182.4]]],
 // Sun Devil Fitness fields: one lawn with a rounded west end, cut by a strip of four sand courts.
 [1,[[883.4,1271],[889,1269.2],[948,1269],[1018,1268.4],[1019.4,1300],[1019.4,1352],[1016,1357.6],[1000,1359],[960,1357.6],[947,1356.4],[944,1355.2],[918,1355.6],[908,1354],[896,1349.4],[888,1345],[884,1339.6],[883.6,1333],[886,1322],[886.4,1310],[885,1298],[883,1286]]],
 ...[[949,1271.8,954.4,1279.6],[948,1281.6,955.4,1296],[948,1298.6,955.4,1327.4],[948.4,1329.6,955.6,1344.6]].map(([a,b,c,d])=>[3,[[a,b],[c,b],[c,d],[a,d]]]),
 // Armstrong and Ross-Blakley: walk between the halls, its round court, and the wide concrete drive off McAllister.
 [5,[[1043,1255.6],[1055,1257.8],[1078,1257.8],[1091.4,1257],[1095.4,1250],[1097.4,1251.4],[1094.6,1262.6],[1087.6,1269.6],[1081,1276.6],[1078,1274.6],[1083.6,1265],[1084.6,1261.4],[1078,1260.4],[1070,1261],[1069.6,1264],[1066,1266.6],[1060,1266.4],[1055.6,1263.6],[1054,1260.6],[1043,1259]]],
 // Concrete court under the shade roof of the campus store.
 [5,[[908,1200.6],[934,1200.6],[941,1206],[941,1209.6],[911,1209.8],[908,1207]]],
 // Fitness complex pool court.
 [5,[[896,1396.4],[951.6,1396.4],[953,1420],[953.6,1426],[919,1426],[902,1425],[901.6,1418],[896,1412]]],
 [5,[[906,1406.8],[943.6,1406.8],[947.4,1409.6],[947.4,1418.8],[944.6,1421.6],[906,1421.6]]],
 // Old Main: flower borders between the brick walk and the curved path, and the planted strip against the building.
 [2,[[789.4,1025.9],[792.5,1026.5],[795.6,1026.95],[798.75,1027.1],[800.1,1027.3],[800.1,1030.55],[798.75,1030.5],[795.6,1030],[792.5,1029.1],[789.4,1027.9]]],
 [2,[[804.1,1027.3],[806.25,1027.1],[808.75,1026.7],[811.9,1026],[814.4,1025.5],[814.4,1027.6],[812.5,1028.5],[809.4,1029.5],[806.25,1030.35],[804.1,1030.6]]],
 [2,[[790.5,1029.9],[794,1031.1],[797.5,1031.75],[800.4,1031.95],[800.4,1032.7],[792.3,1032.8],[790.5,1034.4]]],
 [2,[[816,1029.4],[812.5,1030.6],[808,1031.55],[804,1031.95],[804,1032.7],[814.2,1032.8],[816,1034.4]]],
 // Orange Mall and the walk north of the library with its hedge and the brick corner by Cady Mall: concrete slabs, pavers under the pavilion's porch, a gravel bed.
 slab(729.6,1184.3,812.6,1206.4,9),slab(796.4,1184.3,810.6,1201.2,5),slab(796,1184.3,796.45,1192.9,4),slab(746.3,1107.2,792.4,1114.2),slab(753.5,1104.4,790.5,1107.2,2),[4,[[743,1102.6],[750,1102.6],[750,1108.3],[746.3,1110],[739.4,1110],[741.5,1108],[744.5,1107.6]]],slab(...mall.bed,2),
 // Novus Place. The lawn and paths replaced the open construction site in the old survey.
 slab(1180,788,1218.2,826),slab(1186,825,1216,841),slab(1215,789,1233,798.4),
 [1,[[1194.5,800.1],[1205,800.1],[1208,802.6],[1208,811.8],[1205,815.2],[1194,815.2],[1196,809.4],[1195.8,804.5]]],
 // Terraces, ramps and steps, and the planted beds in them, from the plans in levels.js.
 ...sites.flatMap(({rows,floor=8})=>rows.slice().reverse().filter(r=>r[4]!=='beside'&&r[4]!=='pit').map(([a,b,c,d,k])=>slab(a,b,c,d,k==='bed'?2:k==='flat'?floor:8))),
]
// The lawn area where the 2010s lidar saw trees that the 2025 photo no longer has, and the palm rows.
// The football bowl, as a turned rectangle. Nothing grows inside it.
export const bowlFrame={x:885.46,z:635.74,turn:-.244}
// The last one is open grass on the east side lawn in the 2023 aerial photo.
export const cleared=[[791.7,957,813.4,1024],[785,957,820.3,1001],[798.4,1026.5,800.6,1029.4],[804.2,1027.6,807.2,1030],[827.5,976,833.4,1000],[823.5,1042.5,827.5,1046.5],[865.5,738,867.5,740]]
export const palmRows=[[779.5,783.8,12.4],[820.4,824.4,12.4],[826,828,5.6]]
// Lantern posts beside the two long walks.
export const lanterns=[958.7,966.4,973.8,981.6,989.1,996.8].flatMap(z=>[[789.62,z,-1],[814.92,z,1]])
// Gammage forecourt. The two round pools are in the aerial photo; the raised beds and the poles for
// string lights are set dressing on the apron. Angles are measured from the south-west front.
export const gammage={x:565.1,z:1343.9,pools:[[524.24,1340.22,3.98],[570.17,1385.23,3.98]],beds:[[-.98,-.36],[.36,.98]],inner:24.5,outer:26.3,lift:.34,
 poles:[-.875,-.525,-.2,.2,.525,.875]}
export const around=(k,r)=>{const t=k-Math.PI/4;return[gammage.x+Math.sin(t)*r,gammage.z+Math.cos(t)*r]}
// Low tan planters in the W. P. Carey court, [x0, z0, x1, z1], placed from photos and the aerial.
export const planters=[[789.9,1315.2,792,1322.6],[789.9,1326,792.3,1332.8],[796,1337.6,800.4,1341]]
export const inBed=(x,z,pad=0)=>{
 if(planters.some(([a,b,c,d])=>x>a+pad&&x<c-pad&&z>b+pad&&z<d-pad))return true
 const r=Math.hypot(x-gammage.x,z-gammage.z)
 if(r<gammage.inner+pad||r>gammage.outer-pad)return false
 let k=Math.atan2(x-gammage.x,z-gammage.z)+Math.PI/4
 if(k<-Math.PI)k+=Math.PI*2
 if(k>Math.PI)k-=Math.PI*2
 return gammage.beds.some(([a,b])=>k>a+pad/25&&k<b-pad/25)
}
// Mill Avenue street trees [x, z, height, crown, kind, type], read from the 2025 aerial; those on the shaded side are spaced to match.
export const millTrees=[...[592,599,615,621,647,654,661,672.7,680,686,714,722,732.5,743.7,755.5,762.5,791,798,808.5,815,823,834,841,876,882].map((z,i)=>[445.1+(i%3)*.15,z,4.7+(i%4)*.35,2.05+(i%3)*.22,0]),
 ...[628,643,651,659.5,667,674,682,716,727.7,738,745,753,762,792.5,799,808,817,826,836].map((z,i)=>[459.1+(i%3)*.15,z,4.6+(i%4)*.35,1.95+(i%3)*.2,0]),
 // Where the 2023 aerial shows more: two in the island at 6th Street, five on the west pavement north
 // of 3rd, two by its stop, and the palms and young trees of the corner plaza at University Drive.
 ...[[451.4,738.4,5.5,2.3],[452.8,745.4,5,2],[445,507.7,5.2,1.5],[444.8,513.4,4.8,1.4],[445,531.7,4.8,1.4],[445.2,538.2,5.4,1.6],[444.8,543.9,5.2,1.6],[459.2,528.4,5,1.7],[459.1,533.7,5,1.6],[429.8,935.2,3.2,1],[431.3,936.6,3.2,1],[424,926.5,4.5,1.6]].map(t=>[...t,0]),
 ...[[428.8,930.2],[432.1,933.5]].map(([x,z])=>[x,z,8.5,1.1,1,'fan']),
 ...[[443.4,589.8],[442.6,592.4],[439.4,590.2],[436.4,592],[434.6,589.6],[441.2,587]].map(([x,z],i)=>[x,z,6.4+(i%3)*.4,1.8,1,'date'])]
// Greek Village street walls: [path, gates]. Along Rural Road the wall is already in the survey.
const terraceWall=[[1303.4,1137.4],[1316.4,1151.4],[1331.4,1167.8],[1345.4,1183]]
export const villageWalls=[[[[1260.9,1149.2],[1260.9,1199.9]],true],[terraceWall,true]]
// Low walls that people walk around: [path, thickness, height, colour, cap colour].
const bench=[.42,.28,0xded8cc,0xebe6dc]
const tan=[.5,.55,0xb0a595,0xc0b6a6],white=[.4,.5,0xe6e0d4,0xf0ebe0]
export const gardenWalls=[
 // Institute of Religion: planter walls along McAllister, open at the two paths.
 [[[1081.2,1151.4],[1093.7,1151.4],[1093.7,1160]],...tan],[[[1093.7,1161.8],[1093.7,1171.6]],...tan],[[[1093.7,1173.4],[1093.7,1181.6],[1082,1181.6]],...tan],
 // Biodesign: the long white wall beside the walk.
 [[[1109.8,1130],[1109.8,1146]],...white],[[[1109.8,1149],[1109.8,1165]],...white],
 // Hassayampa: long pale benches under the mesquites, in line with the walk (street photo, 2013).
 ...[[1080.6,1359.6],[1084,1360.4],[1080.2,1362],[1084.4,1362.6]].map(([x,z])=>[[[x,z],[x+2.6,z]],...bench]),
]
const strip=(path,w)=>path.slice(1).map((b,i)=>{const a=path[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*w/2,z=(b[0]-a[0])/l*w/2;return[[a[0]+x,a[1]+z],[b[0]+x,b[1]+z],[b[0]-x,b[1]-z],[a[0]-x,a[1]-z]]})
const square=(x,z,w,d=w)=>[[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]]
const arc=([a,b])=>{const n=14,at=i=>a+(b-a)*i/n,ids=[...Array(n+1).keys()];return[...ids.map(i=>around(at(i),gammage.outer)),...ids.reverse().map(i=>around(at(i),gammage.inner))]}
// Outlines that people cannot walk through: beds, poles, lantern posts and the brick planter.
// Pool of the fitness complex, and its field lights: people walk around them.
export const pool=[905.8,1406.6,947.6,1421.8],masts=[[951.4,1297.4],[951.6,1328.6],[1019.6,1303.4],[1019.6,1322.6],[1019.4,1350],[983.4,1359.6]]
export const obstacles=[square((pool[0]+pool[2])/2,(pool[1]+pool[3])/2,(pool[2]-pool[0])/2,(pool[3]-pool[1])/2),...masts.map(([x,z])=>square(x,z,.25)),...strip(terraceWall,.5),...gardenWalls.flatMap(([p,w])=>strip(p,w+.2)),...planters.map(([a,b,c,d])=>square((a+c)/2,(b+d)/2,(c-a)/2,(d-b)/2)),...gammage.beds.map(arc),...gammage.poles.map(k=>square(...around(k,26.9),.12)),...lanterns.map(([x,z])=>square(x,z,.16)),square(802.2,959.35,4.24,2.09),
 // Bulldog Hall: the outside stair on the south side and the two piers under its landing.
 square(991,1255.55,2.4,.75),square(984.4,1256.05,.3),square(988,1256.05,.3),
 // Tooker House: the brick stairwells at the east ends.
 square(919.6,849.65,1.4,2.35),square(918.9,873.75,2.3,.85),
 // Airline headquarters: the low annex and the posts of the shade sail.
 square(329.9,480.8,5.3,9.3),square(360.2,477.4,.1),square(365.4,477.4,.1),square(365.4,487,.1),square(360.2,487,.1),
 // Sonesta: the white garden wall on Ash Avenue.
 square(265.2,736.1,.35,11.5)]

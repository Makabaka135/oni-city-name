
const $=id=>document.getElementById(id),say=x=>$('notice').textContent=x
$('room').insertBefore($('notice'),$('room').children[2])
$('login').after($('notice'))
let key=sessionStorage.oniKey,rev,run=false,loop,seq=0,base=0,at=0
let s=io({path:'/play/io',auth:{key},autoConnect:false})
function stop(){$('rescue').replaceChildren();clearInterval(loop);loop=null;seq++;$('auto').textContent='开启前台自动上报 · 30 秒'}
$('form').onsubmit=e=>{e.preventDefault();key=$('code').value.trim();s.auth={key};s.connect()}
if(key)s.connect()
s.on('connect_error',e=>{say(e.message==='登录码无效'?'登录码无效，请重试':'网络异常，等待重连');if(!s.active){$('login').hidden=false;$('room').hidden=true}})
s.on('connect',()=>{sessionStorage.oniKey=key;say('已连接');$('login').hidden=true;$('room').hidden=false})
let recovery=null
s.on('disconnect',()=>{
 if(loop&&V)recovery={me:V.me,rev,serial:V.serial}
 run=false;stop();endCard();say('连接中断，已停止定位。正在重连…')
 $('rescue').replaceChildren()
})
function recover(v){
 if(!recovery)return
 let valid=run&&!v.match.safety?.[v.me[0]]&&v.match.safetyLevel<3&&v.me===recovery.me&&v.rev===recovery.rev&&v.serial===recovery.serial&&v.leaders[v.me[0]]===v.me
 recovery=null
 if(!valid){say('对局或报点员已变动，请核对后手动开启定位');return}
 if(!loop&&!v.device&&!v.metro){$('auto').click();say('已重连，恢复此前授权的前台定位')}
}
$('out').onclick=()=>{recovery=null;stop();sessionStorage.removeItem('oniKey');location.reload()}
function clock(){let t=base+(run?Math.floor((performance.now()-at)/1000):0);$('clock').textContent=new Date(t*1000).toISOString().slice(11,19)}
setInterval(clock,1000)
const lines=[["S1线", false, [["苹果园", 116.178674, 39.925853], ["金安桥", 116.162586, 39.923298], ["四道桥", 116.13401, 39.91603], ["桥户营", 116.125809, 39.912383], ["上岸", 116.122225, 39.905138], ["栗园庄", 116.123254, 39.89578], ["小园", 116.114443, 39.890465], ["石厂", 116.100334, 39.889378]]], ["1号线八通线", false, [["苹果园", 116.178674, 39.925853], ["古城", 116.190337, 39.90745], ["八宝山", 116.235948, 39.90744], ["玉泉路", 116.252888, 39.907433], ["五棵松", 116.273987, 39.907456], ["万寿路", 116.294765, 39.907474], ["公主坟", 116.309919, 39.907469], ["军事博物馆", 116.321459, 39.907422], ["木樨地", 116.337583, 39.907379], ["南礼士路", 116.352583, 39.907234], ["复兴门", 116.356866, 39.907242], ["西单", 116.374072, 39.907383], ["天安门西", 116.391278, 39.907472], ["天安门东", 116.401216, 39.90778], ["王府井", 116.411571, 39.908069], ["东单", 116.41848, 39.908325], ["建国门", 116.435806, 39.908501], ["永安里", 116.450305, 39.909823], ["国贸", 116.461841, 39.909104], ["大望路", 116.475783, 39.908287], ["四惠", 116.495456, 39.908749], ["四惠东", 116.515664, 39.908495], ["高碑店", 116.531421, 39.909448], ["传媒大学", 116.554639, 39.909215], ["双桥", 116.57676, 39.91014], ["管庄", 116.599002, 39.90909], ["八里桥", 116.618658, 39.906121], ["通州北苑", 116.637252, 39.903864], ["果园", 116.646621, 39.893329], ["九棵树", 116.657533, 39.890278], ["梨园", 116.66872, 39.883677], ["临河里", 116.678811, 39.875496], ["土桥", 116.686349, 39.871926], ["花庄", 116.695495, 39.856722], ["环球度假区", 116.679099, 39.849152]]], ["2号线", true, [["积水潭", 116.373126, 39.948653], ["鼓楼大街", 116.393776, 39.948972], ["安定门", 116.40824, 39.94918], ["雍和宫", 116.417069, 39.949336], ["东直门", 116.435842, 39.941626], ["东四十条", 116.434137, 39.933704], ["朝阳门", 116.434584, 39.924499], ["建国门", 116.435806, 39.908501], ["北京站", 116.427287, 39.904983], ["崇文门", 116.417093, 39.901063], ["前门", 116.397937, 39.900192], ["和平门", 116.384209, 39.900098], ["宣武门", 116.374314, 39.899765], ["长椿街", 116.363355, 39.899433], ["复兴门", 116.356866, 39.907242], ["阜成门", 116.356009, 39.923686], ["车公庄", 116.354357, 39.932397], ["西直门", 116.355426, 39.940474]]], ["3号线", false, [["东四十条", 116.434137, 39.933704], ["工人体育场", 116.450448, 39.934058], ["团结湖", 116.460186, 39.933734], ["朝阳公园", 116.478291, 39.933492], ["石佛营", 116.498874, 39.935224], ["朝阳站", 116.505761, 39.943773], ["姚家园", 116.527282, 39.947749], ["东坝南", 116.547131, 39.95214], ["东坝", 116.547126, 39.965732], ["东坝北", 116.557065, 39.975633]]], ["4号线大兴线", false, [["天宫院", 116.319932, 39.670342], ["生物医药基地", 116.321662, 39.68651], ["义和庄", 116.319079, 39.712387], ["黄村火车站", 116.332611, 39.722966], ["黄村西大街", 116.332631, 39.731769], ["清源路", 116.332513, 39.742724], ["枣园", 116.332204, 39.753458], ["高米店南", 116.331605, 39.763489], ["高米店北", 116.330787, 39.773547], ["西红门", 116.328689, 39.7898], ["新宫", 116.365549, 39.812592], ["公益西桥", 116.370796, 39.836135], ["角门西", 116.371154, 39.84585], ["马家堡", 116.371361, 39.853109], ["北京南站", 116.378963, 39.865029], ["陶然亭", 116.374383, 39.87847], ["菜市口", 116.374425, 39.889296], ["宣武门", 116.374314, 39.899765], ["西单", 116.374072, 39.907383], ["灵境胡同", 116.373746, 39.915912], ["西四", 116.373332, 39.924206], ["平安里", 116.372883, 39.933949], ["新街口", 116.367742, 39.940667], ["西直门", 116.355426, 39.940474], ["动物园", 116.339031, 39.93825], ["国家图书馆", 116.32519, 39.943114], ["魏公村", 116.32322, 39.957904], ["人民大学", 116.321367, 39.966956], ["海淀黄庄", 116.317564, 39.975996], ["中关村", 116.316467, 39.983991], ["北京大学东门", 116.315842, 39.992212], ["圆明园", 116.310186, 39.999662], ["西苑", 116.290908, 39.998258], ["北宫门", 116.277647, 40.002373], ["安河桥北", 116.269956, 40.012195]]], ["5号线", false, [["宋家庄", 116.428368, 39.845849], ["刘家窑", 116.422119, 39.857521], ["蒲黄榆", 116.423087, 39.865584], ["天坛东门", 116.420833, 39.882558], ["磁器口", 116.41994, 39.893172], ["崇文门", 116.417093, 39.901063], ["东单", 116.41848, 39.908325], ["灯市口", 116.417783, 39.917113], ["东四", 116.417493, 39.92437], ["张自忠路", 116.417156, 39.933592], ["北新桥", 116.416884, 39.940782], ["雍和宫", 116.417069, 39.949336], ["和平里北街", 116.418504, 39.958734], ["和平西桥", 116.41797, 39.968258], ["惠新西街南口", 116.417537, 39.977121], ["惠新西街北口", 116.417028, 39.987836], ["大屯路东", 116.417377, 40.003841], ["北苑路北", 116.418089, 40.030436], ["立水桥南", 116.414496, 40.041956], ["立水桥", 116.41235, 40.053032], ["天通苑南", 116.412661, 40.066458], ["天通苑", 116.41289, 40.075248], ["天通苑北", 116.412888, 40.083668]]], ["6号线", false, [["潞阳", 116.757063, 39.890059], ["潞城", 116.747434, 39.902652], ["东夏园", 116.73385, 39.903147], ["郝家府", 116.717826, 39.903195], ["北运河东", 116.707056, 39.903268], ["北运河西", 116.688358, 39.903024], ["通运门", 116.671929, 39.91166], ["通州北关", 116.661131, 39.917962], ["物资学院路", 116.639316, 39.926801], ["草房", 116.615574, 39.924477], ["常营", 116.599722, 39.925696], ["黄渠", 116.578266, 39.924201], ["褡裢坡", 116.563961, 39.924021], ["青年路", 116.517429, 39.923168], ["十里堡", 116.502045, 39.923076], ["金台路", 116.478115, 39.923556], ["呼家楼", 116.461618, 39.923337], ["东大桥", 116.450379, 39.922852], ["朝阳门", 116.434584, 39.924499], ["东四", 116.417493, 39.92437], ["南锣鼓巷", 116.404192, 39.933848], ["北海北", 116.386829, 39.933247], ["平安里", 116.372883, 39.933949], ["车公庄", 116.354357, 39.932397], ["车公庄西", 116.344082, 39.932466], ["二里沟", 116.333701, 39.93241], ["白石桥南", 116.32568, 39.933022], ["花园桥", 116.310683, 39.93234], ["慈寿寺", 116.295467, 39.933268], ["海淀五路居", 116.276531, 39.932584], ["田村", 116.252914, 39.929503], ["廖公庄", 116.227292, 39.932422], ["西黄村", 116.206932, 39.933605], ["杨庄", 116.187004, 39.92785], ["苹果园", 116.178674, 39.925853], ["金安桥", 116.162586, 39.923298]]], ["7号线", false, [["环球度假区", 116.679099, 39.849152], ["花庄", 116.695495, 39.856722], ["高楼金", 116.68434, 39.863154], ["群芳", 116.670792, 39.863515], ["万盛东", 116.657379, 39.863491], ["万盛西", 116.63216, 39.863328], ["黑庄户", 116.599119, 39.858725], ["郎辛庄", 116.569826, 39.856496], ["黄厂", 116.553759, 39.848979], ["焦化厂", 116.537247, 39.855488], ["双合", 116.526836, 39.859691], ["垡头", 116.511821, 39.860728], ["欢乐谷景区", 116.500067, 39.866505], ["南楼梓庄", 116.501084, 39.874578], ["化工", 116.503439, 39.887369], ["百子湾", 116.497768, 39.89253], ["大郊亭", 116.487935, 39.893183], ["九龙山", 116.478879, 39.89321], ["双井", 116.461834, 39.893512], ["广渠门外", 116.448998, 39.893648], ["广渠门内", 116.433877, 39.893673], ["磁器口", 116.41994, 39.893172], ["桥湾", 116.408464, 39.892725], ["珠市口", 116.398372, 39.891334], ["虎坊桥", 116.384596, 39.889486], ["菜市口", 116.374425, 39.889296], ["广安门内", 116.358239, 39.889418], ["达官营", 116.335608, 39.889898], ["湾子", 116.327753, 39.889954], ["北京西站", 116.321218, 39.894706]]], ["8号线", false, [["瀛海", 116.448982, 39.760713], ["德茂", 116.441467, 39.772649], ["五福堂", 116.423903, 39.785046], ["火箭万源", 116.418627, 39.799287], ["东高地", 116.409427, 39.805074], ["和义", 116.402073, 39.814838], ["大红门南", 116.401045, 39.836715], ["大红门", 116.399154, 39.845383], ["海户屯", 116.400301, 39.851805], ["木樨园", 116.399839, 39.859262], ["永定门外", 116.399369, 39.867435], ["天桥", 116.398712, 39.88192], ["珠市口", 116.398372, 39.891334], ["前门", 116.397937, 39.900192], ["王府井", 116.411571, 39.908069], ["金鱼胡同", 116.411178, 39.915387], ["中国美术馆", 116.410803, 39.923705], ["南锣鼓巷", 116.404192, 39.933848], ["什刹海", 116.396219, 39.937583], ["鼓楼大街", 116.393776, 39.948972], ["安德里北街", 116.395145, 39.957227], ["安华桥", 116.394159, 39.968653], ["北土城", 116.394193, 39.976953], ["奥体中心", 116.393759, 39.985837], ["奥林匹克公园", 116.391758, 40.002207], ["森林公园南门", 116.3926, 40.010122], ["林萃桥", 116.372998, 40.021906], ["永泰庄", 116.35458, 40.037728], ["西小口", 116.351644, 40.046873], ["育新", 116.347328, 40.060039], ["霍营", 116.360286, 40.071857], ["回龙观东大街", 116.363027, 40.081194], ["平西府", 116.350425, 40.090607], ["育知路", 116.326992, 40.087863], ["朱辛庄", 116.313698, 40.104297]]], ["9号线", false, [["郭公庄", 116.301889, 39.814322], ["丰台科技园", 116.297176, 39.825233], ["科怡路", 116.297432, 39.83248], ["丰台南路", 116.296552, 39.841106], ["丰台东大街", 116.293857, 39.855111], ["七里庄", 116.294293, 39.866981], ["六里桥", 116.302808, 39.880239], ["六里桥东", 116.315142, 39.886886], ["北京西站", 116.321218, 39.894706], ["军事博物馆", 116.321459, 39.907422], ["白堆子", 116.325762, 39.923818], ["白石桥南", 116.32568, 39.933022], ["国家图书馆", 116.32519, 39.943114]]], ["10号线", true, [["巴沟", 116.293357, 39.974414], ["苏州街", 116.306332, 39.975642], ["海淀黄庄", 116.317564, 39.975996], ["知春里", 116.328709, 39.976334], ["知春路", 116.33996, 39.976476], ["西土城", 116.354314, 39.976372], ["牡丹园", 116.369844, 39.976603], ["健德门", 116.381353, 39.976723], ["北土城", 116.394193, 39.976953], ["安贞门", 116.405954, 39.977005], ["惠新西街南口", 116.417537, 39.977121], ["芍药居", 116.435914, 39.977636], ["太阳宫", 116.448213, 39.973816], ["三元桥", 116.456997, 39.961508], ["亮马桥", 116.461794, 39.949415], ["农业展览馆", 116.461724, 39.941344], ["团结湖", 116.460186, 39.933734], ["呼家楼", 116.461618, 39.923337], ["金台夕照", 116.461743, 39.916838], ["国贸", 116.461841, 39.909104], ["双井", 116.461834, 39.893512], ["劲松", 116.461325, 39.884387], ["潘家园", 116.460926, 39.875387], ["十里河", 116.458103, 39.866135], ["分钟寺", 116.453976, 39.852227], ["成寿寺", 116.447531, 39.845874], ["宋家庄", 116.428368, 39.845849], ["石榴庄", 116.414103, 39.845905], ["大红门", 116.399154, 39.845383], ["角门东", 116.385649, 39.845135], ["角门西", 116.371154, 39.84585], ["草桥", 116.351387, 39.845869], ["纪家庙", 116.333381, 39.844433], ["首经贸", 116.320202, 39.844463], ["丰台站", 116.304501, 39.850249], ["泥洼", 116.304173, 39.858609], ["西局", 116.304106, 39.866676], ["六里桥", 116.302808, 39.880239], ["莲花桥", 116.310347, 39.897867], ["公主坟", 116.309919, 39.907469], ["西钓鱼台", 116.298064, 39.923481], ["慈寿寺", 116.295467, 39.933268], ["车道沟", 116.293818, 39.947923], ["长春桥", 116.294255, 39.958527], ["火器营", 116.289058, 39.965938]]], ["11号线", false, [["模式口", 116.156148, 39.933369], ["金安桥", 116.162586, 39.923298], ["北辛安", 116.164755, 39.915456], ["新首钢", 116.164806, 39.90961]]], ["12号线", false, [["东坝北", 116.557065, 39.975633], ["东坝西", 116.534671, 39.97427], ["驼房营", 116.505628, 39.980439], ["高家园", 116.491552, 39.980373], ["将台西", 116.480045, 39.972663], ["三元桥", 116.456997, 39.961508], ["西坝河", 116.442254, 39.96571], ["光熙门", 116.431761, 39.968337], ["和平西桥", 116.41797, 39.968258], ["安贞桥", 116.407219, 39.968912], ["安华桥", 116.394159, 39.968653], ["马甸桥", 116.382214, 39.968261], ["北太平庄", 116.370037, 39.967882], ["蓟门桥", 116.35597, 39.967747], ["大钟寺", 116.345139, 39.966612], ["人民大学", 116.321367, 39.966956], ["苏州桥", 116.307831, 39.962314], ["长春桥", 116.294255, 39.958527], ["蓝靛厂", 116.282593, 39.957117], ["四季青桥", 116.274193, 39.942414]]], ["13号线", false, [["西直门", 116.355426, 39.940474], ["大钟寺", 116.345139, 39.966612], ["知春路", 116.33996, 39.976476], ["五道口", 116.337742, 39.992894], ["上地", 116.320193, 40.033007], ["清河站", 116.314961, 40.041164], ["西二旗", 116.306295, 40.053034], ["龙泽", 116.319429, 40.070882], ["回龙观", 116.336116, 40.0708], ["霍营", 116.360286, 40.071857], ["立水桥", 116.41235, 40.053032], ["北苑", 116.434518, 40.042997], ["望京西", 116.447987, 39.99416], ["芍药居", 116.435914, 39.977636], ["光熙门", 116.431761, 39.968337], ["柳芳", 116.432728, 39.958157], ["东直门", 116.435842, 39.941626]]], ["14号线", false, [["善各庄", 116.478195, 40.02716], ["来广营", 116.466999, 40.02043], ["东湖渠", 116.467415, 40.010566], ["望京", 116.469409, 39.998521], ["阜通", 116.471544, 39.991835], ["望京南", 116.48188, 39.98467], ["将台", 116.490213, 39.971026], ["东风北桥", 116.485919, 39.958375], ["枣营", 116.474947, 39.944132], ["朝阳公园", 116.478291, 39.933492], ["金台路", 116.478115, 39.923556], ["大望路", 116.475783, 39.908287], ["九龙山", 116.478879, 39.89321], ["平乐园", 116.477307, 39.885275], ["北工大西门", 116.477282, 39.875294], ["十里河", 116.458103, 39.866135], ["方庄", 116.440244, 39.865864], ["蒲黄榆", 116.423087, 39.865584], ["景泰", 116.411026, 39.86525], ["永定门外", 116.399369, 39.867435], ["北京南站", 116.378963, 39.865029], ["景风门", 116.366033, 39.862631], ["西铁营", 116.355953, 39.861358], ["菜户营", 116.342444, 39.867627], ["丽泽商务区", 116.331268, 39.867718], ["东管头", 116.321197, 39.86757], ["西局", 116.304106, 39.866676], ["七里庄", 116.294293, 39.866981], ["大井", 116.276061, 39.865226], ["郭庄子", 116.253068, 39.864841], ["大瓦窑", 116.24048, 39.85947], ["园博园", 116.201643, 39.861328], ["张郭庄", 116.187193, 39.8581]]], ["15号线", false, [["俸伯", 116.684732, 40.132573], ["顺义", 116.657023, 40.129994], ["石门", 116.641117, 40.129802], ["南法信", 116.609535, 40.128478], ["后沙峪", 116.564211, 40.114127], ["花梨坎", 116.557593, 40.084436], ["国展", 116.555127, 40.07003], ["孙河", 116.5347, 40.045113], ["马泉营", 116.50348, 40.033721], ["崔各庄", 116.492968, 40.022201], ["望京东", 116.487105, 40.0032], ["望京", 116.469409, 39.998521], ["望京西", 116.447987, 39.99416], ["关庄", 116.430947, 40.001134], ["大屯路东", 116.417377, 40.003841], ["安立路", 116.407845, 40.002619], ["奥林匹克公园", 116.391758, 40.002207], ["北沙滩", 116.368143, 40.001492], ["六道口", 116.35275, 40.000044], ["清华东路西口", 116.33953, 40.000673]]], ["16号线", false, [["北安河", 116.130428, 40.068128], ["温阳路", 116.161361, 40.068516], ["稻香湖路", 116.188145, 40.068936], ["屯佃", 116.21585, 40.068454], ["永丰", 116.238481, 40.071868], ["永丰南", 116.248154, 40.065575], ["西北旺", 116.257923, 40.048703], ["马连洼", 116.27428, 40.032713], ["农大南路", 116.282272, 40.021398], ["西苑", 116.290908, 39.998258], ["万泉河桥", 116.300157, 39.985067], ["苏州街", 116.306332, 39.975642], ["苏州桥", 116.307831, 39.962314], ["万寿寺", 116.309904, 39.947773], ["国家图书馆", 116.32519, 39.943114], ["二里沟", 116.333701, 39.93241], ["甘家口", 116.334534, 39.923392], ["玉渊潭东门", 116.334546, 39.914042], ["木樨地", 116.337583, 39.907379], ["达官营", 116.335608, 39.889898], ["红莲南路", 116.336668, 39.877533], ["丽泽商务区", 116.331268, 39.867718], ["东管头南", 116.323133, 39.855638], ["丰台站", 116.304501, 39.850249], ["丰台南路", 116.296552, 39.841106], ["富丰桥", 116.287023, 39.836228], ["看丹", 116.272519, 39.83491], ["榆树庄", 116.258964, 39.838742], ["洪泰庄", 116.249321, 39.848538], ["宛平城", 116.229571, 39.849056]]], ["17号线", false, [["嘉会湖", 116.610369, 39.792902], ["次渠", 116.591563, 39.80355], ["次渠北", 116.57667, 39.80939], ["北神树", 116.552736, 39.818596], ["十八里店", 116.495847, 39.8443], ["周家庄", 116.476361, 39.856706], ["十里河", 116.458103, 39.866135], ["潘家园西", 116.450869, 39.875272], ["永安里", 116.450305, 39.909823], ["东大桥", 116.450379, 39.922852], ["工人体育场", 116.450448, 39.934058], ["左家庄", 116.44272, 39.949968], ["西坝河", 116.442254, 39.96571], ["太阳宫", 116.448213, 39.973816], ["望京西", 116.447987, 39.99416], ["红军营", 116.441797, 40.033722], ["清河营", 116.442102, 40.050784], ["天通苑东", 116.44234, 40.068348], ["未来科学城", 116.466838, 40.115628], ["未来科学城北", 116.468858, 40.130075]]], ["18号线", false, [["马连洼", 116.27428, 40.032713], ["上地软件园", 116.286834, 40.043954], ["东北旺", 116.295038, 40.053069], ["龙泽西", 116.309473, 40.07271], ["回龙观西大街", 116.330669, 40.078414], ["文华路", 116.342685, 40.080137], ["回龙观东大街", 116.363027, 40.081194], ["霍营东", 116.376549, 40.082034], ["天通苑", 116.41289, 40.075248], ["太平庄", 116.426731, 40.074126], ["天通苑东", 116.44234, 40.068348]]], ["19号线", false, [["新宫", 116.365549, 39.812592], ["新发地", 116.346333, 39.823455], ["草桥", 116.351387, 39.845869], ["景风门", 116.366033, 39.862631], ["牛街", 116.363481, 39.889605], ["太平桥", 116.363245, 39.909755], ["平安里", 116.372883, 39.933949], ["积水潭", 116.373126, 39.948653], ["北太平庄", 116.370037, 39.967882], ["牡丹园", 116.369844, 39.976603]]], ["昌平线", false, [["昌平西山口", 116.195371, 40.244624], ["十三陵景区", 116.207729, 40.240255], ["昌平", 116.23359, 40.22055], ["昌平东关", 116.262059, 40.221726], ["北邵洼", 116.281949, 40.222001], ["南邵", 116.287534, 40.207492], ["沙河高教园", 116.280465, 40.164666], ["沙河", 116.288865, 40.148278], ["巩华城", 116.293979, 40.1309], ["朱辛庄", 116.313698, 40.104297], ["生命科学园", 116.29423, 40.09479], ["西二旗", 116.306295, 40.053034], ["清河站", 116.314961, 40.041164], ["朱房北", 116.331711, 40.035954], ["清河小营桥", 116.343739, 40.034723], ["学知园", 116.352195, 40.015011], ["六道口", 116.35275, 40.000044], ["学院桥", 116.353438, 39.988206], ["西土城", 116.354314, 39.976372], ["蓟门桥", 116.35597, 39.967747]]], ["大兴机场线", false, [["草桥", 116.351387, 39.845869], ["大兴新城", 116.365522, 39.735583], ["大兴机场", 116.416608, 39.513289]]], ["房山线", false, [["阎村东", 116.100817, 39.729028], ["苏庄", 116.125306, 39.723188], ["良乡南关", 116.140804, 39.723202], ["良乡大学城西", 116.156282, 39.723157], ["良乡大学城", 116.176541, 39.723159], ["良乡大学城北", 116.18348, 39.729906], ["广阳城", 116.184985, 39.74793], ["篱笆房", 116.189486, 39.760636], ["长阳", 116.212692, 39.763871], ["稻田", 116.21884, 39.794885], ["大葆台", 116.291681, 39.80781], ["郭公庄", 116.301889, 39.814322], ["白盆窑", 116.313391, 39.81959], ["花乡东桥", 116.320064, 39.829211], ["首经贸", 116.320202, 39.844463], ["东管头南", 116.323133, 39.855638]]], ["首都机场线", false, [["北新桥", 116.416884, 39.940782], ["东直门", 116.435842, 39.941626], ["三元桥", 116.456997, 39.961508], ["3号航站楼", 116.615583, 40.052657], ["2号航站楼", 116.592808, 40.079311], ["三元桥", 116.456997, 39.961508]]], ["西郊线", false, [["巴沟", 116.293357, 39.974414], ["颐和园西门", 116.263248, 39.985697], ["茶棚", 116.2481, 39.982113], ["万安", 116.231977, 39.984001], ["国家植物园", 116.215722, 39.993537], ["香山", 116.204491, 39.994056]]], ["燕房线", false, [["阎村东", 116.100817, 39.729028], ["紫草坞", 116.08672, 39.724606], ["阎村", 116.080165, 39.716731], ["星城", 116.06137, 39.713681], ["大石河东", 116.039906, 39.709893], ["马各庄", 116.016606, 39.705103], ["饶乐府", 116.006103, 39.701471], ["房山城关", 115.989599, 39.706061], ["燕山", 115.973395, 39.719615]]], ["亦庄线", false, [["宋家庄", 116.428368, 39.845849], ["肖村", 116.448364, 39.834217], ["小红门", 116.459226, 39.827951], ["旧宫", 116.460789, 39.80691], ["亦庄桥", 116.480307, 39.803011], ["亦庄文化园", 116.490632, 39.80689], ["万源街", 116.505403, 39.802971], ["荣京东街", 116.513321, 39.793189], ["荣昌东街", 116.521688, 39.782832], ["同济南路", 116.539901, 39.772962], ["经海路", 116.562321, 39.783673], ["次渠南", 116.581357, 39.795118], ["次渠", 116.591563, 39.80355], ["亦庄火车站", 116.601913, 39.812607]]], ["市郊 · 城市副中心线", false, [["衙门口东站", 116.221, 39.896], ["北京西站", 116.321218, 39.894706], ["北京站", 116.427287, 39.904983], ["北京东站", 116.485, 39.902]]], ["市郊 · 怀密线", false, [["北京北站", 116.356, 39.943], ["清河站", 116.314961, 40.041164]]]],groups=['A','B','C','D'],colors=['#cf3c42','#245bd3','#16854a','#a46100']
const finishSites=new Set('望京 望京南 大望路 九龙山 双井 西局 角门西 五道口 青年路 巴沟 大钟寺 十里堡 玉泉路 万寿路 南礼士路 复兴门 东单 建国门 永安里 四惠 四惠东 高碑店 积水潭 鼓楼大街 安定门 东直门 东四十条 朝阳门 和平门 宣武门 长椿街 阜成门 车公庄 西直门 团结湖 石佛营 朝阳站 姚家园 西红门 新宫 公益西桥 马家堡 菜市口 灵境胡同 西四 平安里 新街口 动物园 魏公村 海淀黄庄 中关村 宋家庄 刘家窑 蒲黄榆 天坛东门 磁器口 灯市口 东四 张自忠路 北新桥'.split(' '))
const quiet=["天安门东", "天安门西", "人民大学", "木樨地", "军事博物馆", "前门", "亮马桥", "万安", "八宝山", "宛平城"]
const zones=[[3, 3, 3, 3, 3, 3, 3, 3], [1, 2, 4, 0, 0, 0, 0, 1, 1, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 2, 2, 1], [3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 2, 1, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 1, 1, 3, 3, 3], [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 3, 3], [1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 2, 1, 1, 2, 2, 1, 1, 2, 0, 0, 0, 0, 0], [3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 3, 3, 3, 3, 3, 1, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4], [3, 3, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 1, 3, 3], [1, 2, 2, 2, 2, 2, 1, 2, 1, 2, 1], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 1, 1, 2, 2, 0, 0, 0, 0, 0], [3, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 0, 0], [0, 0, 0, 3, 3, 3], [0, 0, 0, 4, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 0, 0, 0, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3], [0, 0, 0, 0], [0, 1]],level=["可出站","仅换乘","仅通过","禁入","通行禁玩"],cross=["苹果园", "清河站", "西二旗", "霍营", "立水桥", "马连洼", "回龙观东大街", "天通苑", "天通苑东", "东坝北"]
let tempSites=[];let openNorth=true;let l=10,j=0,d=1,selected=''
function option(list){return list.map((x,n)=>'<option value="'+n+'">'+x+'</option>').join('')}
lines.forEach(([n],i)=>{if(zones[i].some(z=>z!==3))$('line').add(new Option(n,i))})
function button(node,title,fn){let b=document.createElement('button');b.textContent=title;b.onclick=fn;$(node).append(b)}
lines.forEach(([n,r,st],i)=>{
 let row=document.createElement('p'),segments=[]
 st.forEach(([name],j)=>{let z=zones[i][j];if(z===3)return
 if(!segments.length||segments.at(-1).z!==z)segments.push({z,stops:[]})
 segments.at(-1).stops.push(name)})
 row.textContent=n+' · '+(segments.map(({z,stops:a})=>level[z]+' '+(z===0&&a.length>2?a[0]+'至'+a.at(-1):a.join('、'))).join(' → ')||'禁入')
 $('bounds').append(row)
})
function metro(){
 let [name,ring,st]=lines[l],k=ring?(j+d+st.length)%st.length:j+d
 let z=zones[l]
 if(z[j]===3){j=z.findIndex(v=>v!==3);d=1;return metro()}
 if(z[k]===3)k=-1
 $('line').value=l;$('stationPick').replaceChildren()
 st.forEach(([n],i)=>{if(z[i]!==3)$('stationPick').add(new Option(n+' · '+level[z[i]],i))})
 $('stationPick').value=j
 $('access').textContent=['可正常换乘和出站','仅限换乘，禁止出站和故意滞留','仅可随车通过，不能换乘或出站','','正常通行，不得任务、抓捕或蹲守'][z[j]]+(st[j][0]==='清河站'?'。铁路换乘仅走接驳通道。':'')
 if(quiet.includes(st[j][0])||tempSites.includes(st[j][0]))$('access').textContent+=' · 停止游戏，不停留、不抓捕'
 $('reverse').textContent='反向 · '+(st[k]?'往'+st[k][0]:'已到终点')
 $('next').disabled=!st[k];$('next').onclick=()=>{if(V?.metro){let m=V.metro;if(l!==m.l||j!==m.j||d!==m.d)return say('请先确认当前选择');stop();send({rail:[l,k,d]})}else{j=k;metro()}}
 $('transfer').replaceChildren()
 lines.forEach(([n,r,stations],a)=>{let b=stations.findIndex(z=>z[0]===st[j][0]);if(a!==l&&b>=0&&z[j]<2&&zones[a][b]<2)button('transfer','换乘 '+n,()=>{l=a;j=b;d=(zones[a][b+1]??3)===3?-1:1;metro()})})
}
$('line').onchange=e=>{l=+e.target.value;j=0;d=1;metro()}
$('stationPick').onchange=e=>{j=+e.target.value;metro()}
$('reverse').onclick=()=>{d=-d;metro()}
$('post').onclick=()=>{if(l>=lines.length-2&&V.match.stats[V.me[0]].trip!=='市郊铁路')return alert('请先在对局页登记乘市郊铁路');stop();send({rail:[l,j,d]})}
metro()
const xy=([n,x,y])=>[320+(x-116.4)*620,250-(y-39.91)*780]
function railOverlay(){
 return lines.slice(-2).slice(0,openNorth?2:1).map(([name,ring,st],a)=>{
 st=st.filter((_,i)=>zones[27+a][i]!==3);let pts=st.map(xy)
 return '<polyline points="'+pts.join(' ')+'" stroke="#b32538" fill="none" stroke-width="5"/>'+pts.map(([x,y],i)=>{
 let Y=a?y-20:y+([30,-18,30,-18][i]),X=x+(a?(i?34:-32):0)
 return '<circle cx="'+x+'" cy="'+y+'" r="6" fill="white" stroke="#b32538" stroke-width="3"/><text x="'+X+'" y="'+Y+'" text-anchor="middle" fill="#92122b" stroke="white" stroke-width="5" paint-order="stroke" font-size="17" font-weight="bold">'+st[i][0]+'</text>'
 }).join('')
 }).join('')
}
function render(v,gm){
 let north=true
 $('line').lastElementChild.disabled=!north
 if(north!==openNorth){openNorth=north;if(!north&&l===lines.length-1){l=0;j=0;d=1}metro()}

 $('metro').hidden=gm;$('post').disabled=!run
 $('roles').textContent='鬼队 '+v.ghost.join('、')+'　'
 if(gm&&run&&!v.match.scheduled)for(let pair of [['A','B'],['A','C'],['A','D'],['B','C'],['B','D'],['C','D']])button('roles',pair.join('、'),()=>{if(confirm('将 '+pair.join('、')+' 队设为两支鬼队，并重置角色相关计时？'))s.emit('roles',pair)})
 $('rest').replaceChildren()
 for(let x of groups)if(gm||x===v.me[0]){
 let left=v.rest[x]-v.seconds
 if(left>0)$('rest').append(x+' 队停留剩余 '+left+' 秒 ')

 }
 $('news').textContent=gm?'GM 可见全部实时上报':''
 if(!gm)for(let x of groups)if(x!==v.me[0]){
 let item=document.createElement('p'),p=v.news[x],period=Math.max(0,v.match.next[x]-v.seconds)
 item.textContent=x+' 队 · '+(p?p.msg+'（'+new Date(p.t).toLocaleTimeString()+' 上报）':'暂无公开情报')+' · '+period+' 秒后更新'
 $('news').append(item)
 }
 let points=recent(v).filter(([,p])=>p.rail)
 let token=String(openNorth)+JSON.stringify(points.map(([id,p])=>[id,p.rail]))
 if(token===selected)return;selected=token
 $('railNote').innerHTML='<p><b>城市副中心线</b><br>衙门口东站 — 北京西站（7 / 9）— 北京站（2）— 北京东站</p><p><b>怀密线</b><br>北京北站 — 清河站（仅换乘）</p>'
 $('map').innerHTML=lines.slice(0,-2).map(([n,r,st],i)=>{
 let path=st.filter((_,j)=>zones[i][j]!==3)
 return path.length?'<polyline points="'+(r?[...path,path[0]]:path).map(xy).join(' ')+'" stroke="#a9bacc" fill="none" stroke-width="2"/>':''
 }).join('')+railOverlay()+lines.flatMap(([,r,st],i)=>st.map((p,j)=>{
 let [x,y]=xy(p),z=zones[i][j]
 return z===1||z===2||z===4?'<circle cx="'+x+'" cy="'+y+'" r="'+(z===1?6:3)+'" fill="'+(z===4?'#8a439d':z===1?'#e98b14':'white')+'" stroke="#475569"><title>'+p[0]+' · '+level[z]+'</title></circle>':''
 })).join('')+points.map(([id,p],a)=>{
 let [m,b]=p.rail,[x,y]=xy(lines[m][2][b]),col=colors[groups.indexOf(id[0])]
 let X=a%2?470:180,Y=83+Math.floor(a/2)*52
 return '<path d="M'+x+' '+y+'L'+X+' '+Y+'" stroke="'+col+'"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="'+col+'"/><text x="'+X+'" y="'+Y+'" text-anchor="middle" fill="'+col+'" font-weight="bold" font-size="18">'+id+' '+lines[m][2][b][0]+'</text>'
 }).join('')
}

let bound=false
function purgeURL(){
 $('deviceurl').type='password';$('deviceurl').value='';$('urlbox').hidden=true;$('bgmsg').textContent=''
}
function dev(op,fn){
 if(!run||!s.connected||!V)return
 s.timeout(7000).emit('device',{op,rev,serial:V.serial,share:$('publish').checked},(err,r)=>{
 if(err||!r||!s.connected){$('bgmsg').textContent='未确认，请核对绑定状态';return}
 if(fn)fn(r)
 })
}
$('bind').onclick=()=>{
 if(!confirm('授权本局接收 Traccar 后台位置，最多 12 小时。'+($('publish').checked?'按规则向对手公开。':'仅本队和 GM 可见。')+'旧地址将失效，继续？'))return
 stop();dev('bind',path=>{$('deviceurl').value=location.origin+path;$('urlbox').hidden=false;$('bgmsg').textContent='复制后粘贴到 Traccar 的 Server URL，不要发给别人。'})
}
$('copyurl').onclick=async()=>{
 try{await navigator.clipboard.writeText($('deviceurl').value);$('bgmsg').textContent='已复制，请粘贴到 App。'}
 catch{$('deviceurl').type='text';$('deviceurl').select();$('bgmsg').textContent='请手动复制后隐藏。'}
}
$('hideurl').onclick=purgeURL
$('restartGPS').onclick=()=>dev('resume')
$('exitMetro').onclick=()=>{stop();send({exitMetro:true},()=>{if(!bound&&run)$('auto').click()})}
$('unbind').onclick=()=>$('clear').click()
function bgUI(v,mine){
 let b=v.device
 bound=!!b
 if(!bound||!mine||b.last&&!$('urlbox').hidden)purgeURL()
 if(bound){stop();$('publish').checked=b.share}
 $('publish').disabled=bound&&!run
 $('bind').disabled=!run;$('bind').textContent=bound?'重新生成地址':'生成专用地址'
 $('restartGPS').hidden=!b?.hold||!run||!!v.metro;$('unbind').hidden=!bound
 $('gps').disabled=$('auto').disabled=!run||bound||!!v.metro
 $('bgstatus').textContent=!bound?'未绑定 · 可继续使用网页定位':(!run?'对局暂停 · 不写入':b.hold?'手动报点优先 · GPS 写入已暂停':(b.last&&Date.now()-b.last>300000?'定位中断，建议手动报站':b.last&&Date.now()-b.last>180000?'定位过期':b.last&&Date.now()-b.last>60000?'定位延迟':b.status))+(b.last?' · 最近接收 '+new Date(b.last).toLocaleTimeString():'')+' · '+new Date(b.exp).toLocaleTimeString()+' 失效'
}

$('publish').onchange=()=>{stop();if(bound)return dev('share');if(!$('publish').checked)$('clear').click()}
let V,opened,readyTimer
const act=(op,data={},done)=>{if(!s.connected||(!run&&V?.phase!=='终局审核'))return alert('请在联机且对局进行中操作')
const requestId=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);const payload={op,rev,...data,requestId};const send=(retry)=>s.timeout(6000).emit('act',payload,(err,msg,id)=>{if(err&&retry&&s.connected)return send(false);if(err||msg)return alert(msg||'未确认结果，请检查状态');if(done)done(id)});send(true)}
for(let n of [...new Set(lines.flatMap((line,i)=>line[2].filter((p,j)=>zones[i][j]!==3).map(p=>p[0])))].sort((a,b)=>a.localeCompare(b,'zh'))) $('site').add(new Option(n,n))
 $('closeSite').onclick=()=>{const site=$('site').value;if(confirm('暂停 '+site+' 附近游戏并通知全员？'))act('closeSite',{site})}
function beginCard(x){
 if(!confirm('双方均在安全开放空间，不在车厢、站台、安检、闸机或拥挤区域，确认无接触、不追逐？'))return
 act('card',{x,car:false,safe:true},id=>showCard(id,x))
}
function showCard(id,x){
 opened=id;$('partner').textContent='等待同队成员在场确认';$('cardName').textContent=V.me[0]+' → '+x;$('finish').disabled=true;$('finish').textContent='请保持展示 2 秒'
 $('card').showModal()
 clearTimeout(readyTimer);readyTimer=setTimeout(()=>{$('finish').disabled=false;$('finish').textContent='已当面展示，提交确认'},2100)
 $('finish').onclick=()=>act('send',{id},()=>endCard())
 $('abort').onclick=()=>{endCard();act('cancel',{id})}
}
function endCard(){opened=null;clearTimeout(readyTimer);$('card').close()}
$('card').oncancel=e=>{e.preventDefault();$('abort').click()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&opened)$('abort').click()})
const team=()=>$('teamSelect').value
for(let n of [0,1,2])$('give'+n).onclick=()=>act('give',{x:team(),item:n},()=>say('已发放'))
$('bonus').onclick=()=>act('bonus',{x:team(),n:Number(prompt('调整整数积分，扣分填负数')),reason:prompt('仅用于异常纠正，请填写理由')||''})
for(let [id,op] of [['issue','task'],['announce','event']])$(id).onclick=()=>act(op,{x:team(),min:Number($('minutes').value),hold:Number($('hold').value),reward:Number($('reward').value),text:$('bodyText').value},()=>{$('bodyText').value='';say('已发布')})
lines.forEach(([n],i)=>lines[i][2].some(([name],j)=>finishSites.has(name)&&zones[i][j]===0)&&$('fl').add(new Option(n,i)))
$('fl').onchange=()=>{$('fj').replaceChildren();lines[+$('fl').value][2].forEach(([n],i)=>finishSites.has(n)&&zones[+$('fl').value][i]===0&&$('fj').add(new Option(n,i)))}
$('fl').onchange()
$('finalGo').onclick=()=>{if(confirm('以 '+$('fj').selectedOptions[0].text+' 为中心启动 '+(V.mode==='练习'?3:45)+' 分钟终局？'))act('finale',{l:+$('fl').value,j:+$('fj').value})}
lines.forEach(([n],i)=>lines[i][2].some(([name],j)=>finishSites.has(name)&&zones[i][j]===0)&&$('pl').add(new Option(n,i)))
$('pl').onchange=()=>{$('pj').replaceChildren();$('pj').add(new Option('请选择终局中心',''));lines[+$('pl').value][2].forEach(([n],i)=>finishSites.has(n)&&zones[+$('pl').value][i]===0&&$('pj').add(new Option(n,i)))}
$('pl').onchange()
let planPreview=null
function plan(cancel){
 if(cancel){
  if(!confirm('取消当前正式局预约？'))return
  s.timeout(10000).emit('plan',{cancel:true},(err,msg)=>{
   const note=err?'取消失败：'+err:msg||'预约已取消'
   $('planMsg').textContent=note;say(note)
  })
  return
 }
 if(!$('pj').value){$('planMsg').textContent='请选择最终终局中心站';return}
 if(!confirm('确认最终地点并直接抽取两支初始鬼队？系统将从六种组合中按历史抽取次数进行公平性加权，不再核验初始地点。'))return
 $('book').disabled=true;$('planMsg').textContent='正在抽取双鬼队……'
 $('planResults').replaceChildren()
 s.timeout(15000).emit('plan',{l:+$('pl').value,j:+$('pj').value},(err,result)=>{
  $('book').disabled=false
  if(err){$('planMsg').textContent='预约失败：'+err;return}
  $('planMsg').textContent=result?.message||'正式局已预约'
  if(result?.ghostOptions){
   const title=document.createElement('h3');title.textContent='本次抽签概率（抽签前）';$('planResults').append(title)
   const table=document.createElement('table');table.style.width='100%';table.style.borderCollapse='collapse'
   for(const o of result.ghostOptions){
    const tr=document.createElement('tr')
    const left=document.createElement('td');left.textContent=o.ghosts.join('、')+'队'
    const right=document.createElement('td');right.textContent=Number(o.probability||0).toFixed(1)+'%'
    right.style.textAlign='right';tr.append(left,right);table.append(tr)
   }
   $('planResults').append(table)
  }
  $('cancelBook').hidden=false
  say(result?.message||'正式局已预约')
 })
}
$('book').onclick=()=>plan(false)
$('cancelBook').onclick=()=>plan(true)

function display(v,gm){
 V=v
 const previousHunter=$('gmCatchHunter')?.value,previousCaught=$('gmCatchCaught')?.value
 const m=v.match,t=v.seconds,side=v.me[0],u=m.stats[side],f=n=>Math.floor(n/60)+'分'+Math.floor(n%60)+'秒'
 if(opened&&(!run||!m.pending.some(p=>p.id===opened&&!p.sent)))endCard()
 const text=(area,msg)=>{const a=document.createElement('p');a.textContent=msg;$(area).append(a)}
 for(let key of ['statusBox','claims','tools','todo','history','gmQueue'])$(key).replaceChildren()
 if(tempSites.join()!==m.closedSites.join()){tempSites=m.closedSites;metro()}
 $('siteControl').hidden=!gm||!run
 $('alerts').textContent=(tempSites.length?'临时避让 · '+tempSites.join('、')+'。请停止当地游戏并正常离开。':'')+(m.quietHere?' 本队最近报站处于避让区，请停止游戏。':'')
 $('restoreSites').replaceChildren()
 if(gm)for(const site of tempSites)button('restoreSites','恢复原规则 · '+site,()=>act('openSite',{site}))
 $('admin').hidden=!gm||!run
 $('safeStatus').textContent='安全等级 '+m.safetyLevel+' · '+(m.safetyNotice||'')+(m.safety?.[side]?' · 本队安全暂停中':'');$('safeStop').hidden=gm||!run||!!m.safety?.[side];$('safeGM').replaceChildren();
 const safe=(a)=>s.timeout(5000).emit('safety',a,(err,msg)=>say(err?'未确认，请联系 GM':msg||'已确认'));
 $('safeStop').onclick=()=>safe({op:'stop',reason:prompt('安全暂停原因（可简述）')||'安全原因'});
 if(gm){for(const [level,label] of [[1,'解除全场限制'],[2,'局部限制'],[3,'全场安全暂停（可改为线下休息）'],[4,'紧急终止（不可恢复）']])button('safeGM',label,()=>{let reason=prompt('安全管理理由');if(reason&&confirm(label+'？'))safe({op:'level',level,reason})});for(const x of groups)button('safeGM',x+(m.safety?.[x]?' 恢复':' 暂停'),()=>safe({team:x,op:m.safety?.[x]?'resume':'stop'}));button('safeGM','全场安全通知',()=>{let text=prompt('安全通知');if(text!==null)safe({op:'notice',text})})}

 $('stage').replaceChildren()
 $('finishZone').hidden=!gm||!run||!!m.finale||m.scheduled
 $('planUI').hidden=!gm||!['待开始','已预约'].includes(v.phase);$('book').hidden=v.phase==='已预约';$('cancelBook').hidden=v.phase!=='已预约'
 $('rules').textContent='现场管理及安全要求优先。遇到限流、警戒或其他风险，请立即停止并联系 GM。'
 if(v.phase==='已预约')text('stage','北京时间 10:00 自动开始 · 初始鬼队已随机抽取：'+v.ghost.join('、')+(gm?' · 终局中心 '+m.center:''))
  if(run&&m.protectRemaining>0)text('stage','开局抓捕保护期 · '+f(m.protectRemaining)+' · 可以正常移动，但禁止抓捕、亮牌及确认')
 if(run&&!m.results)text('stage',m.helper?m.helper+' 队临时支援 · 抓获后恢复一鬼':m.aidAt>t?'无抓获增援倒计时 '+f(m.aidAt-t):'正在等待符合条件的支援队伍')
 let zone=m.finale,review=v.phase==='终局审核',todo=m.tasks.filter(q=>q.status==='待审核').length
 $('gmDesk').hidden=!gm
 if(gm){
 $('gmSummary').textContent='待审核 '+todo+' · 待处理申请 '+m.pending.length+' · 安全等级 '+m.safetyLevel
 for(const q of m.tasks.filter(q=>q.status==='待审核').sort((a,b)=>a.end-b.end)){
 text('gmQueue',q.x+' 队 · '+q.reward+' 分 · '+q.text+'\n回复：'+(q.answer||'')+(q.criteria?'\n审核参考：'+q.criteria:''))
 if(run||review){button('gmQueue','通过 '+q.x,()=>act('pass',{id:q.id,version:q.version||0,submission:q.submission||0}));button('gmQueue','退回 / 不通过 '+q.x,()=>act('fail',{id:q.id,version:q.version||0,submission:q.submission||0}))}
 }
 if(!todo)text('gmQueue','暂无待审核任务')
 for(const q of m.tasks.filter(q=>q.status==='已通过'&&q.award&&!q.award.bonus))button('gmQueue','撤销审核 '+q.x+' · '+q.reward+'分',()=>{const reason=prompt('撤销理由');if(reason)act('undoReview',{id:q.id,version:q.version||0,submission:q.submission||0,reason})})
 for(const a of (m.adjustments||[]).filter(a=>!a.undone))button('gmQueue','撤销调分 '+a.x+' · '+a.n+'分 · '+a.reason,()=>{const reason=prompt('撤销理由');if(reason)act('undoBonus',{id:a.id,reason})})

 }

 if(m.results){
 text('stage','最终排名 · 同分比抓获次数，再比逃跑时长')
 m.results.forEach((r,i)=>{
 let place=m.results.findIndex(k=>k.points===r.points&&k.caught===r.caught&&k.free===r.free)+1
 text('stage',place+'　'+r.x+' 队　'+r.points+' 分\n抓获 '+r.caught+' · 被抓 '+r.lost+' · 逃跑 '+f(r.free)+' · 任务 '+r.done+'/'+r.total)
 })
 return
 }
 if(review)text('stage',gm?'请在任务页完成审核 · 剩余 '+todo+' 项':'已停止计时，等待 GM 结算')
 else if(zone?.name==='原地答题')text('stage','原地答题，无需集合')
 else if(zone)text('stage',zone.name+' · 奖励区 '+(zone.round===1?3:1)+' 公里 · '+(zone.round===1?'收缩':'结束')+'倒计时 '+f(Math.max(0,(zone.round===1?zone.mid:zone.end)-t)))
 if(gm&&run)text('stage','待审核 '+todo+' · 抓捕 '+m.pending.length+' · 异常报点 '+groups.filter(k=>!v.pos[v.leaders[k]]||t-v.pos[v.leaders[k]].at>=300).length)
 for(let [k,y] of Object.entries(m.stats))if(y.trip&&y.limit&&t-y.depart>=y.limit)text('stage',k+' 队'+y.trip+'已到时，请在安全地点下车并登记。')
 $('points').textContent=gm?groups.map((x,i)=>x+'  '+m.points[i]).join('　'):m.rank===null?'终局积分及排名隐藏':'本队 '+m.points[groups.indexOf(side)]+' 分 · 第 '+m.rank+' 名'
 for(let [x,z] of Object.entries(m.stats)){
 const hunter=v.ghost.includes(x)
 text('statusBox',x+' 队 · '+(hunter?'鬼队':'逃跑')+(z.wait>t?' · 等待 '+f(z.wait-t):'')+(z.block>t?' · 禁反抓 '+z.last+' '+f(z.block-t):'')+(z.shield>t?' · 保护 '+f(z.shield-t):'')+(v.rest[x]>t?' · 任务停留 '+f(v.rest[x]-t):'')+' · 无敌 ×'+z.bag[0]+' 定位 ×'+z.bag[1]+' 加时 ×'+z.extra+(z.cd>t?' · 冷却 '+f(z.cd-t):''))
 }
 $('carChoice').hidden=true;$('card').hidden=true
 if(gm&&run){
 const panel=document.createElement('section');panel.id='gmManualCatch';panel.style.cssText='border:1px solid #d8dee8;border-radius:12px;padding:12px;margin:10px 0;background:#fff'
 const heading=document.createElement('h3');heading.textContent='GM · 微信报备抓捕结算';panel.append(heading)
 const note=document.createElement('p');note.textContent='玩家在线下完成抓捕后微信联系 GM。核实双方队伍及当前身份，再登记结算；不需要玩家在平台申请。';panel.append(note)
 const row=document.createElement('div');row.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:8px'
 const hunter=document.createElement('select'),caught=document.createElement('select')
 hunter.id='gmCatchHunter';caught.id='gmCatchCaught'
 hunter.setAttribute('aria-label','抓捕方鬼队');caught.setAttribute('aria-label','被抓方人队')
 for(const team of groups){
  const role=v.ghost.includes(team)?'（鬼队）':'（人队）'
  hunter.add(new Option(team+'队 '+role,team))
  caught.add(new Option(team+'队 '+role,team))
 }
 hunter.value=v.ghost.includes(previousHunter)?previousHunter:(v.ghost[0]||'A')
 caught.value=groups.includes(previousCaught)&&!v.ghost.includes(previousCaught)?previousCaught:(groups.find(team=>!v.ghost.includes(team))||'B')
 row.append(hunter,caught);panel.append(row)
 const state=document.createElement('p');state.textContent='当前鬼队：'+v.ghost.join('、')+'；结算后抓捕方转为人队，被抓方转为鬼队。';panel.append(state)
 const submit=document.createElement('button');submit.type='button';submit.textContent='核实微信报备并立即结算';submit.style.cssText='width:100%;margin-top:8px;background:#245dcc;color:white;border:0;padding:12px;border-radius:8px'
 submit.onclick=()=>{
  const h=hunter.value,x=caught.value
  if(h===x)return alert('抓捕方与被抓方不能相同')
  if(!confirm('确认已通过微信核实线下抓捕？\n\n抓捕方：'+h+'队（当前鬼队）\n被抓方：'+x+'队（当前人队）\n\n结算后立即交换身份，抓捕方 +50 分，被抓方 −40 分。此操作不可直接撤销。'))return
  submit.disabled=true
  act('gmCatch',{h,x},()=>{submit.disabled=false})
 }
 panel.append(submit)
 $('claims').append(panel)
 }
 if(gm)for(let p of m.pending){
 const id=p.id
 text('claims',(p.h+' → '+p.x+' · '+(p.finalAt?'旧版申请已确认':p.sent?'旧版申请待处理':'旧版亮牌流程未提交')))
 if(!p.finalAt&&p.sent&&p.witness)button('claims','处理旧申请：确认成立',()=>{if(confirm('确认旧版线上申请成立？仍按旧流程30秒后结算。'))act('accept',{id})})
 button('claims','撤销旧版申请',()=>{if(confirm('撤销这条旧版线上申请？'))act('reject',{id})})
 }
 if(!gm&&run&&u.wait<=t){
 if(v.ghost.includes(side)){
 for(let x of groups.filter(x=>!v.ghost.includes(x))){
 /* 抓捕改由微信报备 GM 线下核实，不再提供玩家端亮牌入口。 */
 if(u.bag[1]&&u.cd<=t)button('tools','定位 '+x,()=>{if(confirm('消耗定位卡查询最新授权位置？'))act('use',{item:1,x})})
 }
 }else if(u.bag[0]&&u.cd<=t)button('tools','使用 8 分钟无敌卡',()=>{if(confirm('现在开启保护？'))act('use',{item:0})})
 }
 for(let e of m.events)text('todo',(e.live?'公告 · ':'预计 '+f(e.at-t)+' 后发布 · ')+e.text)
 for(let q of (gm?[...m.tasks].sort((a,b)=>(b.status==='待审核')-(a.status==='待审核')||a.end-b.end):m.tasks)){
 let id=q.id;text('todo',q.x+' 队 · '+q.status+' · '+q.reward+' 分 '+(q.status==='执行中'?f(Math.max(0,q.end-t)):'')+'\n'+q.text+(q.answer?'\n回复：'+q.answer:''))
 if(gm&&q.criteria)text('todo','审核参考：'+q.criteria)
 if(gm&&['执行中','待审核'].includes(q.status)){button('todo','GM 安全改题',()=>{let reason=prompt('修改理由');if(!reason)return;let text=prompt('无需移动的替代题');if(text)safe({op:'editTask',id,reason,text,min:300})});button('todo','GM 安全撤销',()=>{let reason=prompt('撤销理由');if(reason)safe({op:'cancelTask',id,reason})})}
 if(gm&&run&&!q.remote&&q.end>t&&['执行中','待审核'].includes(q.status))button('todo','等分换题',()=>{if(confirm('保留分值和截止时间，清除原回复并取消停留？'))act('replace',{id})})
 if(q.hold&&q.status==='执行中'&&(!q.started||q.started>t)){
 text('todo',q.started?'剩余停留 '+f(q.started-t):'本任务需原地停留 '+q.hold/60+' 分钟')
 if(!gm&&run&&!q.started)button('todo','已远离避让区，安全停留',()=>act('hold',{id}))
 }else if(!gm&&run&&q.status==='执行中')button('todo','提交回复',()=>{let a=prompt(q.text);if(a)act('submit',{id,text:a,version:q.version||0})})
 if(!gm&&run&&!zone&&u.extra&&!q.extended&&q.status==='执行中')button('todo','加时 5 分钟',()=>{if(confirm('消耗一张加时卡？'))act('extend',{id})})
 if(gm&&(run||review)&&q.status==='待审核'){button('todo','通过并加分',()=>act('pass',{id,version:q.version||0,submission:q.submission||0}));button('todo',review?'不通过':'退回',()=>act('fail',{id,version:q.version||0,submission:q.submission||0}))}
 }
 if(gm){text('history','GM 操作记录（最近100项）');for(const a of m.audit||[])text('history',f(a.at)+' · '+a.op+' · '+(a.team||'全场')+(a.reason?' · '+a.reason:''))}for(let [n,msg] of m.history)text('history',f(n)+' · '+msg)
}
let tab=0,baseMap,marks,track={},playing,tokenCount='',roleGM=false
const pages=[['game','travel'],['share','metro'],['street','intel','latest'],['jobs'],['review','records']]
$('history').parentNode.id='records';$('records').open=true
let jobs=document.createElement('section');jobs.id='jobs';jobs.innerHTML='<h2>任务与公告</h2>';$('room').append(jobs)
for(let i of ['admin','todo'])jobs.append($(i))
$('review').append($('records'));let desk=document.createElement('section');desk.id='gmDesk';desk.hidden=true;desk.innerHTML='<h2>GM 集中审核</h2><p id="gmSummary"></p><div id="gmQueue"></div>';jobs.prepend(desk);$('roles').parentNode.id='intel';$('list').parentNode.id='latest'
function showTab(n){
 tab=n
 pages.forEach((list,k)=>list.forEach(id=>{if(id!=='records')$(id).style.display=k===n?'':'none'}))
 Array.from($('tabs').children).forEach((b,i)=>b.className=i===tab?'active':'')
 if(n===2&&baseMap)setTimeout(()=>{baseMap?.resize?.();renderMap()},0);else if(baseMap){clearPins();lastDraw=''}
 window.scrollTo(0,0)
}
;['对局','报站','地图','任务','记录'].forEach((x,i)=>button('tabs',x,()=>showTab(i)))
showTab(0)
let mapRows=[],mapPins=[],mapGeneration=0,firstMap=true,chosen='',timerMap,lastDraw='',mapEpoch=0
const pinRecords=new Map(), coordCache=new Map();let retryMap, pendingDraw='',retryCount=0
const mapMsg=x=>$('mapMsg').textContent=x
function clearPins(){
 ++mapGeneration;clearTimeout(timerMap);clearTimeout(retryMap);pendingDraw='';retryCount=0;pinRecords.clear();coordCache.clear()
 if(baseMap&&mapPins.length)baseMap.remove(mapPins)
 mapPins=[];$('pins').replaceChildren();$('detailsMap').textContent=''
}
function wide(on){
 $('activeMap').classList.toggle('wide',on);document.body.classList.toggle('wide',on)
 $('wide').textContent=on?'退出全屏':'全屏'
 requestAnimationFrame(()=>baseMap?.resize?.())
}
$('wide').onclick=()=>wide(!$('activeMap').classList.contains('wide'))
window.addEventListener('keydown',e=>{if(e.key==='Escape')wide(false)})
function closeMap(){wide(false);
 ++mapEpoch;clearPins()
 baseMap?.destroy();baseMap=null;lastDraw='';chosen='';firstMap=true
 $('activeMap').hidden=true;$('startMap').hidden=false;$('startMap').disabled=false
 mapMsg('')
}
$('closeMap').onclick=closeMap
function viewAll(){
 if(!mapPins.length)return
 if(mapPins.length===1)baseMap.setZoomAndCenter(15,mapPins[0].getPosition())
 else baseMap.setFitView(mapPins,true,[55,48,55,48],16)
}
$('allMap').onclick=viewAll
$('plusMap').onclick=()=>baseMap?.zoomIn()
$('minusMap').onclick=()=>baseMap?.zoomOut()
function renderMap(){
 if(!baseMap||tab!==2)return
 const rows=mapRows,sig=JSON.stringify(rows)
 if(sig===pendingDraw||(!pendingDraw&&sig===lastDraw))return
 lastDraw=''
 const gen=++mapGeneration
 clearTimeout(timerMap);clearTimeout(retryMap)
 if(pendingDraw!==sig)retryCount=0
 pendingDraw=sig
 const key=p=>p.geo?JSON.stringify(p.geo.slice(0,2)):null
 const allowed=new Map(rows.map(([id,p])=>[id,JSON.stringify(p)]))
 const keys=new Set(rows.map(([,p])=>key(p)).filter(Boolean))
 for(const k of coordCache.keys())if(!keys.has(k))coordCache.delete(k)
 // Never retain a marker whose exact published record is no longer visible.
 for(const [id,r] of pinRecords)if(allowed.get(id)!==r.sig){baseMap.remove(r.marker);pinRecords.delete(id)}
 function refreshControls(){
 mapPins=[...pinRecords.values()].map(r=>r.marker)
 $('pins').replaceChildren();$('detailsMap').textContent=''
 for(const [id,r] of pinRecords){button('pins',id,r.focus);$('pins').lastChild.style.color=r.color;if(id===chosen)r.describe()}
 if(!pinRecords.has(chosen))chosen=''
 if(mapPins.length&&firstMap){viewAll();firstMap=false}
 }
 function paint(){
 for(const [id,p] of rows){
 if(pinRecords.has(id))continue
 const point=p.geo?coordCache.get(key(p)):lines[p.rail[0]][2][p.rail[1]].slice(1)
 if(!point)continue
 let color=colors[groups.indexOf(id[0])],tag=document.createElement('span')
 let prior=id.endsWith('·前');tag.textContent=id;tag.style.cssText='display:block;padding:7px 10px;border:2px solid white;color:white;font:bold 14px system-ui;box-shadow:0 1px 5px #0004;border-radius:20px;background:'+color
 if(prior){tag.style.background='white';tag.style.borderColor=color;tag.style.color=color}
 const marker=new AMap.Marker({zIndex:prior?90:110,position:point,content:tag,anchor:'center',title:id})
 const describe=()=>{$('detailsMap').textContent=id+' · '+(id.split("·")[0].length===1?'对手情报 · ':'')+new Date(p.t).toLocaleTimeString()+' · '+p.msg}
 function focus(){chosen=id;describe();baseMap.setZoomAndCenter(Math.max(15,baseMap.getZoom()),point)}
 marker.on('click',focus);baseMap.add(marker);pinRecords.set(id,{marker,sig:JSON.stringify(p),focus,describe,color})
 }
 refreshControls()
 }
 paint()
 if(!rows.length){firstMap=true;pendingDraw='';lastDraw=sig;return mapMsg('等待 GPS 或地铁报站')}
 const missing=[...keys].filter(k=>!coordCache.has(k))
 function success(){pendingDraw='';lastDraw=sig;retryCount=0;mapMsg('可见点位 '+mapPins.length+' · 点标记查看时间和详情')}
 if(!missing.length)return success()
 function attempt(){
 if(gen!==mapGeneration||!baseMap||tab!==2)return
 const token=++mapGeneration
 let settled=false
 function finish(ok,locations){
 if(settled||token!==mapGeneration||!baseMap||tab!==2)return
 settled=true;clearTimeout(timerMap)
 if(ok&&locations?.length===missing.length&&locations.every(p=>p&&Number.isFinite(p.getLng?.())&&Number.isFinite(p.getLat?.()))){
 missing.forEach((k,i)=>coordCache.set(k,locations[i]));paint();return success()
 }
 mapMsg('部分 GPS 转换失败，保留有效点位；可用快照或单点查看。')
 retryCount++
 retryMap=setTimeout(()=>{if(token===mapGeneration&&baseMap&&tab===2){pendingDraw='';lastDraw='';renderMap()}},Math.min(30000,3000*retryCount))
 }
 mapMsg('可见点位 '+mapPins.length+' · 正在转换其余 GPS 坐标…')
 timerMap=setTimeout(()=>finish(false),8500)
 try{AMap.convertFrom(missing.map(k=>{const [lat,lng]=JSON.parse(k);return new AMap.LngLat(lng,lat)}),'gps',(status,r)=>finish(status==='complete',r?.locations))}catch{finish(false)}
 }
 attempt()
}
$('startMap').onclick=()=>{
 let epoch=++mapEpoch
 $('startMap').disabled=true;mapMsg('正在连接高德…')
 function failed(msg){if(epoch===mapEpoch){closeMap();mapMsg(msg)}}
 s.timeout(6000).emit('jsconfig',(err,cfg)=>{
 if(epoch!==mapEpoch)return
 if(err||!cfg)return failed(err?'网络超时，请重试':'还未配置 JS API Key，可继续用快照。')
 window._AMapSecurityConfig={serviceHost:location.origin+'/play/tiles/'+cfg.token+'/_AMapService'}
 function begin(){
 if(epoch!==mapEpoch)return
 try{
 $('activeMap').hidden=false;$('startMap').hidden=true
 baseMap=new AMap.Map('canvasMap',{zoom:11,center:[116.397,39.909],viewMode:'2D',dragEnable:true,zoomEnable:true,touchZoom:true,resizeEnable:true})
 renderMap()
 }catch{failed('互动地图初始化失败，请检查 JS Key 或改用快照。')}
 }
 if(window.AMap)return begin()
 let el=document.createElement('script')
 el.src='https://webapi.amap.com/maps?v=2.0&key='+encodeURIComponent(cfg.key)
 let timeout=setTimeout(()=>failed('高德加载超时，可用下方快照。'),15000)
 el.onload=()=>{clearTimeout(timeout);begin()}
 el.onerror=()=>{clearTimeout(timeout);failed('无法加载高德，请检查网络或使用快照。')}
 document.head.append(el)
 })
}

let snapshotIds=[],requestNo=0,blobURL
function clearShot(){
 requestNo++;snapshotIds=[];$('shot').hidden=true;$('shot').removeAttribute('src');$('legend').textContent=''
 if(blobURL)URL.revokeObjectURL(blobURL)
 $('load').disabled=false
}
$('load').onclick=()=>{
 clearShot()
 let n=requestNo
 $('load').disabled=true;$('legend').textContent='正在获取高德街道图…'
 s.timeout(19000).emit('amap',(err,r)=>{
 if(n!==requestNo)return
 $('load').disabled=false
 if(err||r.error){$('legend').textContent=err?'请求超时，请重试':r.error;return}
 snapshotIds=r.legend
 $('shot').src=blobURL=URL.createObjectURL(new Blob([r.img],{type:'image/png'}));$('shot').hidden=false
 $('legend').textContent='快照 '+new Date(r.at).toLocaleTimeString()+' · 编号及报点时间 '+r.legend.map(([id,t],i)=>(i+1)+' '+id+' '+new Date(t).toLocaleTimeString()).join(' / ')
 })
}
let lastList=''
function recent(v){
 return Object.entries({...v.pos,...v.news}).flatMap(([id,p])=>p.prev?[[id,p],[id+'·前',p.prev]]:[[id,p]])
}
function drawGeo(){
 if(!V){clearShot();lastList='';return}
 let pts=recent(V).filter(([,p])=>p.geo||p.rail)
 if(V.phase==='已结束'||snapshotIds.some(([id,t])=>!pts.some(([k,p])=>(k===id||k===id+'·前')&&p.t===t)))clearShot()
 $('load').hidden=!pts.some(([id])=>!id.endsWith('·前'))
 if(JSON.stringify(mapRows)!==JSON.stringify(pts)&&$('load').disabled)clearShot()
 mapRows=pts;if(['已结束','终局审核'].includes(V.phase))closeMap();else renderMap();let sig=JSON.stringify(pts);if(sig===lastList)return;lastList=sig
 $('geoList').replaceChildren()
 if(!pts.length)$('geoList').textContent='暂无可见坐标。开始对局后在「报站」获取位置或发送地铁站。'
 for(let [id,p] of pts){
 let xy=p.geo?[p.geo[1],p.geo[0]]:lines[p.rail[0]][2][p.rail[1]].slice(1)
 let a=document.createElement('a')
 a.style.cssText='display:block;color:#2459bf;padding:14px 0;border-bottom:1px solid #eee'
 a.href='https://uri.amap.com/marker?position='+xy.join(',')+'&name='+encodeURIComponent(id)+'&coordinate='+(p.geo?'wgs84':'gaode')+'&src=oni&callnative=0'
 a.target='_blank';a.rel='noopener noreferrer';a.textContent=id+' · '+(p.rail?lines[p.rail[0]][2][p.rail[1]][0]:'GPS')+' · '+new Date(p.t).toLocaleTimeString()+'　高德查看 ↗'
 $('geoList').append(a)
 }
}
s.on('disconnect',()=>{purgeURL();V=null;closeMap();mapRows=[];drawGeo();$('geoList').replaceChildren();$('room').hidden=true})
let priorStage='',lastAlarm=''
function v4(v,gm){
 if(priorStage!==v.phase&&['终局审核','已结束'].includes(v.phase)){wide(false);showTab(0)}
 priorStage=v.phase
 $('room').hidden=false;$('tabs').children[1].hidden=gm

 if(gm&&tab===1)showTab(0)
 $('tabs').children[0].textContent=v.match.pending.length?'对局 •':'对局'
 $('tabs').children[3].textContent=v.match.tasks.some(q=>q.status===(gm?'待审核':'执行中'))?'任务 •':'任务'
 if(['已结束','终局审核'].includes(v.phase))$('publish').checked=false
 const alarm=v.match.pending.filter(p=>p.sent?(gm||p.x===v.me[0]):p.h===v.me[0]&&p.by!==v.me&&!p.witness).map(p=>p.id+!!p.dispute+!!p.finalAt).join()
 if(alarm&&alarm!==lastAlarm){wide(false);showTab(0);$('claims').scrollIntoView({block:'center'})}
 lastAlarm=alarm
 drawGeo()
 $('move').replaceChildren()
 for(let [x,z] of Object.entries(v.match.stats)){
 let p=document.createElement('p'),hunter=v.ghost.includes(x),t=v.seconds,wait=n=>Math.ceil(n/60)+' 分钟'
 p.textContent=x+' 队 · '+(z.trip?z.trip+' '+wait(t-z.depart)+(z.limit&&t-z.depart>=z.limit?' 已到时，请安全下车':''):hunter?'情报间隔 '+(z.chase>=3600?4:z.chase>=2700?6:8)+' 分钟 · 有效追捕 '+wait(z.chase)+(z.chase<1800?'，满 30 分钟补一张定位卡':'，已补定位卡'):'市郊铁路 '+z.rides+'/3')+(z.split>t?' · '+z.scout+' 侦察剩余 '+wait(z.split-t):'')
 if(hunter)p.textContent+=' · 打车 '+z.cabs+'/3'
 $('move').append(p)
 if(gm||!run||z.wait>t)continue
 if(z.split>t&&v.me===z.scout)continue
 if(z.trip)button('move','确认下车',()=>act('arrive'))
 else{
 if(!(v.rest[x]>t)){
 if(hunter&&z.cabs<3)button('move','打车 · 20 分钟',()=>act('taxi'))
 button('move','单车 · 15 分钟',()=>act('bike'))
 if(hunter||z.rides<3)button('move','乘市郊铁路',()=>act('railride'))
 }
 }
 if(x==='A'&&z.split>t)button('move','已汇合',()=>act('join'))
 else if(false&&!hunter&&x==='A'&&z.splits<3&&z.nextSplit<=t)button('move','分队侦察',()=>{let scout=prompt('请先交接报点，报点员不可侦察。输入 A01、A02，30 分钟内汇合');if(scout)act('split',{scout})})
 }
}

s.on('state',v=>{
 if(rev!==v.rev||V&&V.serial!==v.serial){$('rescue').replaceChildren();stop();if(V&&V.serial!==v.serial)$('publish').checked=false}
 rev=v.rev;run=v.phase==='进行中';base=v.seconds;at=performance.now();clock()
 const gm=v.me==='GM';render(v,gm);display(v,gm);v4(v,gm);$('who').textContent=gm?'GM 控制台':v.me+' · '+v.me[0]+' 队';$('phase').textContent=v.phase+'　在线 '+v.online.join(' · ')
 const x=v.me[0],mine=v.leaders[x]===v.me
 $('duty').replaceChildren()
 for(let [team,id] of Object.entries(v.leaders)){
 let p=document.createElement('p'),pos=v.pos[id],age=pos?Math.max(0,v.seconds-pos.at):0
 let d=v.deviceDiagnostics?.[team],lag=d?.last?Math.max(0,Math.floor((Date.now()-d.last)/1000)):null;let diag=v.metroDiagnostics?.[team]?'地铁手动定位':!d?'未绑定后台':d.hold?'手动优先':lag===null?'等待定位':lag<=60?'后台正常':lag<=180?'后台延迟':lag<=300?'后台过期':'后台中断';
 p.textContent=diag+' · '+team+' 队报点员 '+id+' · '+(v.online.includes(id)?'在线':'离线')+' · '+(pos?(age>=300?'报点过期 · ':'')+Math.floor(age/60)+' 分 '+age%60+' 秒前':'尚未报点')
 if(age>=120)p.style.color=age>=300?'#b32323':'#975600'
 $('duty').append(p)
 }
 if(!gm&&!mine&&run)button('duty','接替本队报点',()=>{
 if(confirm('确认接替？将清除本队原有报点和对外情报。请重新选择共享并报点。'))s.timeout(5000).emit('take',{rev,serial:v.serial},(e,ok)=>say(e||!ok?'交接未确认，请核对报点员。侦察员需先汇合。':'交接完成，请重新报点'))
 })
 $('phase').textContent+=' · '+v.mode
 $('share').hidden=!mine;$('metro').hidden=!mine;$('ops').replaceChildren()
 if(gm)for(let [op,label] of Object.entries(run?{pause:'暂停',end:'结束并删除位置'}:v.phase==='终局审核'?(v.match.tasks.some(q=>q.status==='待审核')?{}:{end:'公布最终排名'}):v.phase==='已结束'?{reset:'新一局'}:v.phase==='暂停'?{start:'继续',end:'结束并删除位置'}:v.phase==='已预约'?{unbook:'取消预约'}:{start:'开始演练'})){
 let b=document.createElement('button');b.textContent=label;b.onclick=()=>{if(op==='unbook')return plan(true);if((op!=='reset'||confirm('新一局将清空排名，已保存截图？'))&&(op!=='official'||confirm('正式开局？服务器将按对局时间自动发题。'))&&(op!=='end'||confirm('结束后未审核任务不计分。结束并清空位置？已确认抓捕将立即结算，未裁决申请将作废。')))s.emit('control',op)};$('ops').append(b)}
 for(let n of ['gps','auto','rail'])$(n).disabled=!run
 if(v.device||v.metro)recovery=null;bgUI(v,mine);metroUI(v);recover(v);$('heading').textContent=gm?'各队最近上报':'本队最近上报';$('list').textContent=Object.keys(v.pos).length?'':'暂无上报'
 for(let [id,p] of recent({pos:v.pos})){let a=document.createElement('article');a.textContent=id+'　'+p.msg+'　'+new Date(p.t).toLocaleTimeString();$('list').append(a)}
})
let lastMetroKey=''
function metroUI(v){
 let m=v.metro,k=m?JSON.stringify(m):''
 if(k!==lastMetroKey){lastMetroKey=k;if(m){l=m.l;j=m.j;d=m.d;metro();stop()}}
 $('metroStatus').textContent=m?'地铁模式 · 已确认 '+lines[m.l][2][m.j][0]:'地面模式 · 选择实际车站后确认进站'
 $('exitMetro').hidden=!m;$('exitMetro').disabled=!run||!m||![0,4].includes(zones[m.l][m.j]);$('post').textContent=m?'确认当前站／换乘／修正':'确认进站';$('next').textContent=m?'确认到达下一站':'预览下一站';$('rail').disabled=!run||!!m
}
function send(data,done){if(!run||!s.connected)return say('请先连接并开始对局');s.timeout(7000).emit('report',{rev,serial:V.serial,two:true,share:$('publish').checked,...data},(err,ok)=>{say(!err&&ok?'服务器已收到':'未确认送达，请重试');if(!err&&ok&&done)done()})}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&loop&&run)gps()})
function gps(){if(!run||document.hidden||V?.metro)return;let n=++seq;say('正在定位…')
 navigator.geolocation.getCurrentPosition(p=>{if(n===seq&&run&&!document.hidden)send({lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy})},()=>{if(n===seq){say(loop?'定位暂不可用，将自动重试；可手动报站':'定位失败，可手动报站')}},{enableHighAccuracy:true,timeout:14000,maximumAge:0})}
$('gps').onclick=gps
$('auto').onclick=()=>{$('rescue').replaceChildren();if(loop){stop();say('已停止自动定位');return}loop=setInterval(gps,30000);$('auto').textContent='停止自动上报';gps()}
$('rail').onclick=()=>{stop();if($('station').value.trim())send({station:$('station').value})}
$('clear').onclick=()=>{stop();if(s.connected){s.emit('clear');say('已请求删除，请检查列表')}else say('请重连后再删除')}

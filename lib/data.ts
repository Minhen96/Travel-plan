// 行程数据：改行程只要改这个文件
export type Stop = [time: string, name: string, note: string, alt: string, nav: string[], photos: string[]];
export type Day = { id: string; m: string; d: string; wk: string; c: 'hz'|'sh'|'sz'|'dis'|'home'; theme: string; must: string[]; stay: string; stops: Stop[] };
export const CITY: Record<string,string>={hz:'杭州',sh:'上海',sz:'苏州',dis:'上海',home:'上海'};
export const HZH='铂思湾酒店（湖滨涌金广场店）',SHH='如家精选（外滩四川北路地铁站店）';
export const PH: Record<string,string>={gulou:'鼓楼',hefang:'河坊街',yujie:'南宋御街',fountain:'西湖音乐喷泉',hubin:'湖滨',gongchen:'拱宸桥',feilai:'飞来峰',lingyin:'灵隐寺',yongfu:'永福寺',longjing:'龙井茶园',baochu:'宝石山 · 保俶塔',beishan:'北山街一带',baidi:'白堤',duanqiao:'断桥 · 白堤',boat:'西湖手摇船',taiziwan:'太子湾',huagang:'花港观鱼',leifeng:'雷峰塔',sudi:'苏堤',zhangyuan:'张园',northbund:'北外滩',lujiazui:'陆家嘴夜景',garden:'外白渡桥',bund:'外滩夜景',yuyuan:'豫园',chenghuang:'城隍庙 · 豫园商城',tianai:'鲁迅公园',duolun:'多伦路',lao1933:'1933 老场坊',nanjing:'南京路步行街',museum:'上海博物馆东馆',lujiaqiao:'陆家嘴天桥',pudongart:'浦东美术馆',cruise:'黄浦江游船',zhuozheng:'拙政园',shizilin:'狮子林',pingjiang:'平江路',liuyuan:'留园',xiyuan:'西园寺',shantang:'山塘街',disney:'迪士尼城堡',qibao:'七宝老街',xujiahui:'徐家汇天主堂',bibliotheca:'徐家汇藏书楼',wukang:'武康大楼',wukangrd:'武康路',xintiandi:'新天地',sinan:'思南公馆',peace:'和平饭店'};
export const CR: Record<string,string>={zhangyuan1:'Livelikerw · CC BY-SA 3.0',lujiazui1:'Daniel Lu · CC BY-SA 4.0',lujiazui2:'Larry Qian · CC0',beishan1:'Shujianyang · CC BY-SA 4.0',beishan2:'Bjoertvedt · CC BY-SA 4.0',xiyuan1:'kanegen · CC BY 2.0',xiyuan2:'kanegen · CC BY 2.0',boat1:'Jakub Hałun · CC BY-SA 3.0',boat2:'Haluk Comertel · CC BY 3.0',hubin1:'Bjoertvedt · CC BY-SA 4.0',hubin2:'Bjoertvedt · CC BY-SA 4.0',tianai1:'carpkazu · CC BY-SA 3.0',lujiaqiao1:'Traveler100 · CC BY-SA 4.0',chenghuang1:'shankar s. · CC BY 2.0',chenghuang2:'Jacob Ehnmark · CC BY 2.0',qibao1:'Esin Üstün · CC BY 2.0',qibao2:'Esin Üstün · CC BY 2.0',museum1:'Nat4Eben · CC BY-SA 4.0',museum2:'Alexey Yakovlev · CC0',feilai1:'Wikimedia Commons · CC BY-SA 3.0',feilai2:'Jakub Hałun · CC BY-SA 4.0',shantang1:'Windmemories · CC BY-SA 4.0',shantang2:'Another Believer · CC BY-SA 4.0',bibliotheca1:'Wikimedia Commons · CC BY-SA 3.0',huagang1:'LBM1948 · CC BY-SA 4.0',huagang2:'lienyuan lee · CC BY 3.0',sinan1:'钉钉 · CC BY-SA 4.0',sinan2:'Antigng · CC BY-SA 4.0',longjing1:'Wishva de Silva · CC BY-SA 3.0',longjing2:'Shizhao · CC BY 1.0',yongfu1:'CatOnMars · CC BY 4.0',cruise1:'David Stanley · CC BY 2.0',cruise2:'Ding Kezhong · CC BY-SA 4.0',bund1:'Lloyd Tudor · CC BY-SA 4.0',bund2:'DvTor8303 · CC0',disney1:'Jeremy Thompson · CC BY 2.0',disney2:'Jeremy Thompson · CC BY 2.0',northbund1:'David Zhang · CC BY-SA 2.0',northbund2:'Supanut Arunoprayote · CC BY 4.0',hefang1:'jensimon7 · CC BY 2.0',hefang2:'ChinaUli2010 · CC BY 3.0',shizilin1:'King of Hearts · CC BY-SA 4.0',shizilin2:'King of Hearts · CC BY-SA 4.0',duanqiao1:'CatOnMars · CC BY 4.0',duanqiao2:'CatOnMars · CC BY 4.0',leifeng1:'lienyuan lee · CC BY 3.0',leifeng2:'Yinweichen · CC BY-SA 4.0',wukangrd1:'SSYoung · CC BY-SA 4.0',wukangrd2:'Windmemories · CC BY-SA 4.0',baochu1:'钉钉 · CC BY-SA 4.0',baochu2:'CatOnMars · CC BY 4.0',gongchen1:'Windmemories · CC BY-SA 4.0',gongchen2:'Windmemories · CC BY-SA 4.0',xujiahui1:'钉钉 · CC BY-SA 4.0',xujiahui2:'Wikimedia Commons · CC BY 3.0',yuyuan1:'Stefan Fussan · CC BY-SA 3.0',yuyuan2:'Chainwit. · CC BY 4.0',baidi1:'钉钉 · CC BY-SA 4.0',baidi2:'Shujianyang · CC BY-SA 4.0',pingjiang1:'song songroov · CC BY 3.0',pingjiang2:'kevinmcgill · CC BY-SA 2.0',zhuozheng1:'King of Hearts · CC BY-SA 4.0',zhuozheng2:'King of Hearts · CC BY-SA 4.0',yujie1:'钉钉 · CC BY-SA 4.0',yujie2:'钉钉 · CC BY-SA 4.0',sudi1:'钉钉 · CC BY-SA 4.0',sudi2:'Circa24 · CC BY-SA 4.0',liuyuan1:'Another Believer · CC BY-SA 4.0',liuyuan2:'Another Believer · CC BY-SA 4.0',lingyin1:'Tyg728 · CC BY-SA 4.0',lingyin2:'Tyg728 · CC BY-SA 4.0',garden1:'Suicasmo · CC0',garden2:'Suicasmo · CC0',pudongart1:'Lt2818 · CC BY-SA 4.0',duolun1:'Public domain',duolun2:'Windmemories · CC BY-SA 4.0',xintiandi1:'Leynadmar · CC BY-SA 4.0',xintiandi2:'xiquinhosilva · CC BY 2.0',nanjing1:'Hermann Luyken · CC0',nanjing2:'Hermann Luyken · CC0',fountain1:'Hermann Luyken · CC0',fountain2:'Hermann Luyken · CC0',peace1:'Supanut Arunoprayote · CC BY 4.0',peace2:'Chainwit. · CC BY 4.0',lao19331:'Chainwit. · CC BY 4.0',lao19332:'Chainwit. · CC BY 4.0',wukang1:'N509FZ · CC BY-SA 4.0',wukang2:'钉钉 · CC BY-SA 4.0',gulou1:'ChinaUli2010 · CC BY 3.0',gulou2:'钉钉 · CC BY-SA 4.0',taiziwan1:'zhiyin586 · CC BY 3.0',taiziwan2:'zhiyin586 · CC BY 3.0'};
export const DAYS: Day[]=[
{id:'d1230',m:'12',d:'30',wk:'周三',c:'hz',theme:'到达 · 老城 · 湖滨夜晚',must:['19:30 西湖音乐喷泉'],stay:HZH,stops:[
 ['到达','萧山机场 → 市区','地铁 19 号线到西湖文化广场转 1 号线；打车到西湖约 ¥150–180','太晚到就跳过老城，直接湖滨吃饭、看喷泉',['杭州萧山国际机场'],[]],
 ['15:00','老城 citywalk','鼓楼 → 晓霞弄 → 大井巷（最安静）→ 河坊街 → 南宋御街','宝石山看日落（约 17:00）；雨天逛 in77',['杭州鼓楼','大井巷','河坊街','南宋御街'],['gulou','hefang','yujie']],
 ['18:00','晚饭：奎元馆 / 新周记','奎元馆吃片儿川、拌川；别点西湖醋鱼','新白鹿；河坊街小吃',['奎元馆','新周记'],[]],
 ['19:00','西湖音乐喷泉','19:30 开始，约 15 分钟。1 号线龙翔桥 C 口；19:00 前到，或往南走到"诗酒趁年华"船那边，人少','',['西湖音乐喷泉'],['fountain']],
 ['20:00','湖滨银泰 in77 / 武林夜市','逛街，或打车去武林夜市吃宵夜','小河直街 + 拱宸桥运河夜景（打车约 20 分钟）',['湖滨银泰in77','武林夜市','拱宸桥'],['hubin','gongchen']]]},
{id:'d1231',m:'12',d:'31',wk:'周四 · 跨年',c:'hz',theme:'灵隐寺 · 龙井村 · 北山街',must:['灵隐下午场 11:00 起入园','湖滨 16:00 起管控'],stay:HZH,stops:[
 ['10:30','打车到"灵隐公交站"','不要直接导航灵隐寺，网约车开不到门口','早起就先去法喜寺，11:00 再回灵隐',['灵隐公交站','法喜寺'],[]],
 ['11:00','飞来峰 → 灵隐寺 → 永福寺','预约下午场（12:00–17:00，最早 11:00 可入园）；带护照原件','',['灵隐寺','永福寺'],['feilai','lingyin','yongfu']],
 ['13:30','午饭','永福寺附近，或坐电瓶车（约 10 元）去法喜寺吃素面','',['法喜寺'],[]],
 ['14:30','龙井村茶园','打车或坐公交去，走茶园；别跟着推销的人去喝茶','中国茶叶博物馆（雨天）',['龙井村','中国茶叶博物馆'],['longjing']],
 ['16:30','北山街 → 断桥','大佛寺遗址 → 玛瑙寺 → 西泠桥 → 平湖秋月 → 白堤 → 断桥，看日落和亮灯（18:00）','先上宝石山看日落，再走北山街（推荐）',['宝石山','北山街','断桥残雪'],['baochu','beishan','baidi','duanqiao']],
 ['19:00','跨年晚饭','提前订位，吃完早点回酒店；湖滨 20:00 起周边禁车，走路回','钱江新城灯光秀 19:30（节日可能调整，当天确认）',['钱江新城灯光秀'],[]]]},
{id:'d0101',m:'1',d:'1',wk:'周五 · 元旦',c:'sh',theme:'西湖坐船 → 高铁 → 北外滩夜景',must:['乌龟潭线 15:00 前上船','外滩 18:00 亮灯','泰公线约 21:40 末班'],stay:SHH,stops:[
 ['9:30','西湖手摇船（杭州）','导航"马家湾码头"，乌龟潭线约 2 小时；150 元/小时/船，最多 6 人；船上没厕所','金沙港码头上船',['马家湾码头'],['boat']],
 ['11:30','太子湾 → 花港观鱼','都在码头附近，免费','雷峰塔 + 苏堤南段（高铁改 16:00–17:00）',['花港观鱼','雷峰塔'],['huagang','taiziwan','leifeng','sudi']],
 ['12:30','午饭后回酒店拿行李','','',[],[]],
 ['15:00','杭州东 → 上海虹桥','高铁约 1 小时；刷护照进站，走人工通道','候补；或杭州站、杭州西站的车次',['杭州东站'],[]],
 ['16:00','到上海，入住酒店','虹桥站坐 10 号线直达四川北路站（约 50 分钟），走 8 分钟到酒店','张园（南京西路站）',['如家精选酒店(上海外滩四川北路地铁站店)','张园'],['zhangyuan']],
 ['17:30','北外滩滨江等亮灯','天潼路站坐 12 号线一站到国际客运中心；或从酒店走 20 分钟','南京路步行街走到外滩，北京东路口上观景台',['北外滩滨江','世界会客厅'],['northbund','lujiazui']],
 ['18:30','北外滩 → 外白渡桥','世界会客厅 → 黄浦路 → 外白渡桥（桥上看外滩），回北外滩或四川北路吃晚饭','过桥走外滩到南京东路',['外白渡桥'],['garden','bund']],
 ['20:30','2 元轮渡去陆家嘴','公平路渡口坐泰公线，约 21:40 末班；在陆家嘴吃宵夜，2 号线到南京东路换 10 号线回','直接走回酒店',['公平路轮渡站'],[]]]},
{id:'d0102',m:'1',d:'2',wk:'周六 · 假期',c:'sh',theme:'豫园 · 虹口老街 · 外滩夜景',must:['豫园 9:00–16:30','外滩 18:00 亮灯'],stay:SHH,stops:[
 ['9:30','10 号线到豫园站','从酒店直达，约 15 分钟','',[],[]],
 ['10:00','豫园','40 元，预留 1–1.5 小时；假期人多，越早越好','排长队就先去虹口，豫园改天',['豫园'],['yuyuan']],
 ['11:30','城隍庙、豫园商城','南翔馒头店只点鲜肉小笼，或在一楼外卖窗口买；商城小吃偏贵','',['城隍庙','南翔馒头店(豫园店)'],['chenghuang']],
 ['14:00','鲁迅公园 → 甜爱路 → 多伦路','打车约 20 分钟。甜爱路是情侣马路：爱心红绿灯、爱情邮筒、情诗墙；多伦路有名人旧居和老咖啡馆；多伦路边的四新食苑吃本帮菜','张园（南京西路站）',['甜爱路','多伦路文化名人街','四新食苑(四川北路店)'],['tianai','duolun']],
 ['16:00','1933 老场坊','老屠宰场改造，旋转坡道和光影很出片；晴天下午最好看','The Stage 白玉兰观景台日落场',['1933老场坊','白玉兰观景台'],['lao1933']],
 ['17:30','晚饭','四川北路或北外滩一带','',[],[]],
 ['19:30','外滩彩光 → 南京东路步行街','过外白渡桥走外滩，再逛步行街；伴手礼：沈大成糕点、第一食品鲜肉月饼。回酒店：南京东路站 10 号线两站','人太多就留在北外滩',['外滩','南京路步行街'],['bund','nanjing']]]},
{id:'d0103',m:'1',d:'3',wk:'周日 · 假期',c:'sh',theme:'上博东馆 · 陆家嘴 · 黄浦江夜游',must:['上博要预约','16:00 停止入场','夜游船约 ¥144'],stay:SHH,stops:[
 ['10:15','去上海科技馆站','10 号线到南京东路换 2 号线，约 40 分钟','直接打车约 30 分钟',[],[]],
 ['11:00','上海博物馆东馆','大克鼎在 1 楼青铜馆，屋顶花园别错过；"金冠之下：新罗文物精华展"到 1/18。节假日要在小程序"上海博物馆参观预约"预约','上海图书馆东馆（就在旁边）',['上海博物馆东馆','上海图书馆东馆'],['museum']],
 ['14:30','陆家嘴天桥 + 滨江','天桥拍三件套，滨江步道散步；东方明珠不一定要上去','滨江往南走到船厂 1862，人少',['陆家嘴天桥','船厂1862'],['lujiaqiao','lujiazui']],
 ['17:00','等亮灯，轮渡回浦西','18:00 亮灯后坐东复线（东昌路 → 复兴东路，2 元）','浦东美术馆（10:00–21:00，17:00 后 8 折）',['东昌路渡口','浦东美术馆'],['pudongart']],
 ['18:30','十六铺 · 黄浦江夜游船','约 45 分钟，夜航约 144 元/人，元旦提前在携程买；船上风大','外滩源、圆明园路散步',['十六铺码头'],['cruise']],
 ['20:00','外滩、老码头晚饭','回酒店：豫园站 10 号线直达四川北路','金茂君悦 87 楼酒吧 / 上海中心 52 楼朵云书院',['老码头'],[]]]},
{id:'d0104',m:'1',d:'4',wk:'周一',c:'sz',theme:'苏州一日：园林 · 平江路 · 山塘街',must:['拙政园 17:00 停止入园','苏博周一闭馆','20:30 回程车'],stay:SHH,stops:[
 ['9:30','打车到上海站 → 苏州站','约 10 分钟到上海站，高铁约 30 分钟；别买苏州北、园区、新区、苏州南','3 号线宝山路站一站到上海火车站；或 10 号线直达虹桥',['上海火车站'],[]],
 ['11:00','拙政园','7:30–17:30，周一照常开','狮子林（就在旁边）',['拙政园','狮子林'],['zhuozheng','shizilin']],
 ['13:00','平江路','午饭、慢逛；比山塘街人少，吃的多','平江路茶馆听评弹',['平江路'],['pingjiang']],
 ['15:00','留园 + 西园寺','打车去留园（约 55 元），隔壁西园寺看五百罗汉堂；留园 17:00 停止入园，最晚 15:30 到','古城骑共享单车',['留园','西园寺'],['liuyuan','xiyuan']],
 ['17:30','山塘街夜景','从留园走约 1 公里，看夜景、吃晚饭','平江路吃完直接回上海',['山塘街'],['shantang']],
 ['20:30','苏州站 → 上海站','到上海站打车回酒店约 10 分钟','改签早一点的车',['苏州站'],[]]]},
{id:'d0105',m:'1',d:'5',wk:'周二',c:'dis',theme:'上海迪士尼',must:['7:30 出门','11 号线末班约 22:25'],stay:SHH,stops:[
 ['7:30','打车去迪士尼','约 50 分钟–1 小时，¥100–130；地铁 10 号线到交通大学换 11 号线约 1 小时 10–20 分','',['上海迪士尼乐园'],['disney']],
 ['白天','先看剧场演出','开演前 10–15 分钟排就有位；雷鸣山漂流 1/19 前检修，探险家独木舟整个 1 月检修','',[],[]],
 ['午饭','出园或园内','出园去迪士尼小镇左转第一家新旺茶餐厅（约 55 元）；园内巴博萨肋排饭、冰淇淋最稳，火鸡腿评价差','',['迪士尼小镇'],[]],
 ['晚上','人少刷大项目 + 烟花','看烟花时排热力追踪，基本不用等；日落后骤冷，带帽子手套暖宝宝','太冷就 20:00 前离园',[],[]],
 ['回程','11 号线 / 打车','末班约 22:25–22:30；打车别上桥去停车场，沿河边小路到对面邻家美利亚酒店东北门叫车','',['邻家美利亚酒店'],[]]]},
{id:'d0106',m:'1',d:'6',wk:'周三',c:'sh',theme:'西线：七宝 · 徐家汇 · 武康路 · 新天地',must:['天主堂工作日可进','爵士吧 19:00–23:00'],stay:SHH,stops:[
 ['9:30','去七宝','10 号线到交通大学换 11 号线到徐家汇，再换 9 号线（约 1 小时）','打车约 40 分钟',[],[]],
 ['10:30','七宝老街','边逛边吃当午饭：汤包、海棠糕、臭豆腐；老街不大、商业化，当"吃小吃 + 浅逛"','跳过，13:00 直接去徐家汇',['七宝老街'],['qibao']],
 ['13:30','徐家汇天主堂 → 书院 → 藏书楼','工作日随意进；穿着整洁','港汇恒隆（雨天）',['徐家汇天主堂','徐家汇书院'],['xujiahui','bibliotheca']],
 ['15:30','武康大楼 → 武康路 → 安福路 → 延庆路','沿衡山路走到武康大楼（约 1.5 公里）；傍晚拍武康大楼更好看；延庆路、东湖路人比安福路少','巨鹿路；张园',['武康大楼','安福路','延庆路'],['wukang','wukangrd']],
 ['18:30','新天地吃饭、逛夜景','东湖路走到陕西南路站，1 号线一站到黄陂南路；回酒店：新天地站 10 号线直达','饭前逛思南公馆 + 复兴公园',['新天地','思南公馆'],['xintiandi','sinan']],
 ['21:00','和平饭店爵士酒吧','先到先得，门票 418 元/人可全额抵消费','外滩散步',['和平饭店'],['peace']]]},
{id:'d0107',m:'1',d:'7',wk:'周四',c:'home',theme:'回程：9C6515 16:40',must:['13:30 前到 T2','值机 J19–J34'],stay:'',stops:[
 ['9:30','早餐、买伴手礼','酒店早餐 ¥38/人；国际饭店蝴蝶酥可前一晚点奥乐齐外卖','行李寄前台，去北外滩或苏州河边走一圈',[],[]],
 ['11:30','退房，打车去浦东机场 T2','约 50 分钟，约 ¥150–200','10 号线到南京东路换 2 号线；或 2 号线到龙阳路转磁浮',['浦东国际机场T2航站楼'],[]],
 ['13:30','到 T2 办登机','春秋航空 9C6515，一般在 T2，J19–J34 柜台（以当天为准）','',[],[]],
 ['16:40','起飞','','',[],[]]]}
];
export const TODO: [string,string][]=[
 ['现在','3 人在 12306 用护照注册并完成核验（要 3–5 个工作日）'],
 ['已订','上海酒店：如家精选（外滩四川北路站）。出发前发消息确认接待外宾、核对房型有窗'],
 ['现在','迪士尼 1/5 门票（官方 App，实名护照；12/29 23:59 前可全额退）'],
 ['12/18','1/1 杭州东 → 上海虹桥高铁开售（12306 设提醒，没抢到就候补）'],
 ['12/21','1/4 上海站 → 苏州站，和 20:30 左右的回程票'],
 ['12/24 8:00','小程序「杭州灵隐飞来峰」约 12/31 下午场（一个手机号最多 5 人）'],
 ['12/27 起','小程序「上海博物馆参观预约」约 1/3 上博东馆'],
 ['尽早','携程买 1/3 黄浦江夜游船（18:30 左右，夜航）'],
 ['尽早','订 12/31 杭州跨年晚饭'],
 ['可选','The Stage 白玉兰观景台日落票（现在是备选）'],
 ['出发前','支付宝绑卡或用 TNG；装高德地图、12306、饿了么'],
 ['出发前三天','看杭州、上海天气预报']];
export const PACK=['护照（每天随身带原件）','长款防风羽绒服','保暖内衣 + 毛衣','帽子、手套、围巾','暖宝宝贴','防滑好走的鞋','折叠伞 + 薄雨衣（迪士尼排队不能撑伞）','充电宝 + 线','转换插头（中国用两扁脚 / 八字三脚，马来西亚是英式方三脚）','少量人民币现金'];

export type Pic = { src: string; id: string; lab: string };
export const pics = (keys: string[]): Pic[] =>
  keys.flatMap(k => [1, 2].filter(n => CR[k + n]).map(n => ({ src: `/img/${k}${n}.jpg`, id: k + n, lab: PH[k] })));
export const cityLabel = (c: Day['c']) => (c === 'dis' ? '迪士尼' : c === 'home' ? '回程' : CITY[c]);
export const amap = (place: string, city: string) =>
  `https://uri.amap.com/search?keyword=${encodeURIComponent(place)}&city=${encodeURIComponent(city)}&callnative=1`;

// 每天封面照片
export const HERO: Record<string, string> = {
  d1230: 'hefang1', d1231: 'duanqiao1', d0101: 'lujiazui1', d0102: 'yuyuan1', d0103: 'lujiazui2',
  d0104: 'zhuozheng1', d0105: 'disney1', d0106: 'wukang1', d0107: 'garden1',
};
export const cityOf = (day: Day, stopIndex = 0) =>
  day.id === 'd0101' && stopIndex < 4 ? '杭州' : day.c === 'sz' ? '苏州' : day.c === 'hz' ? '杭州' : '上海';

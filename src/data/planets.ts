import { CelestialBody, TeachingLesson } from '../types';

export const CELESTIAL_BODIES: CelestialBody[] = [
  {
    id: 'sun',
    name: '太阳',
    englishName: 'Sun',
    type: 'star',
    mass: '1.989 x 10^30 kg',
    massRatio: 333000,
    diameter: 1392700,
    diameterRatio: 109,
    distFromSun: 0,
    distFromSunKm: '0',
    orbitalPeriod: 0,
    orbitalPeriodText: '无 (太阳系中心)',
    rotationPeriod: 609.6, // ~25.4 days
    rotationPeriodText: '约 25-35 天 (自转速度依温度和纬度变化)',
    orbitalSpeed: 0,
    gravity: 274,
    gravityRatio: 28,
    temperature: '约 5,500°C (表面) / 15,000,000°C (核心)',
    moonsCount: 0,
    moonsList: [],
    tilt: 7.25,
    inclination: 0,
    orbitColor: 'rgba(239, 68, 68, 0.2)',
    bodyColor: ['#F59E0B', '#EF4444', '#DC2626'],
    glowColor: 'rgba(239, 68, 68, 0.6)',
    description: '太阳是太阳系的中心天体，是一颗黄矮星。它占据了太阳系总质量的99.86%，通过核心处的核聚变反应释放出巨大的能量，为地球生命的存在提供了光和热。',
    funFacts: [
      '太阳的体积大到可以容纳大约130万个地球。',
      '太阳产生的能量来自于核聚变：每秒钟将大约6亿吨氢转化为氦。',
      '太阳风是由太阳上层大气射出的超高速带电粒子流，会与地球磁场作用产生壮丽的极光。'
    ],
    atmosphere: [
      { name: '氢 (H)', percentage: '73.46%' },
      { name: '氦 (He)', percentage: '24.85%' },
      { name: '氧 (O)', percentage: '0.77%' },
      { name: '碳 (C)', percentage: '0.29%' }
    ],
    structure: {
      core: '核心区：进行热核反应，温度高达一千五百万度，密度极高。',
      mantle: '辐射区与对流区：光子通过大量吸收和重发射在辐射区缓慢向外传递，之后在对流区通过等离子体翻滚对流传达表面。',
      crustOrAtmosphere: '光球层与日冕层：光球层即我们看到的耀眼表面，外面包围着稀薄但温度极高的色球层和日冕。'
    }
  },
  {
    id: 'mercury',
    name: '水星',
    englishName: 'Mercury',
    type: 'terrestrial',
    mass: '3.301 x 10^23 kg',
    massRatio: 0.055,
    diameter: 4879,
    diameterRatio: 0.38,
    distFromSun: 0.387,
    distFromSunKm: '5790 万公里',
    orbitalPeriod: 87.97,
    orbitalPeriodText: '88 天',
    rotationPeriod: 1407.6, // 58.6 days
    rotationPeriodText: '58.6 天',
    orbitalSpeed: 47.36,
    gravity: 3.7,
    gravityRatio: 0.38,
    temperature: '-180°C 至 430°C',
    moonsCount: 0,
    moonsList: [],
    tilt: 0.034,
    inclination: 7.0,
    orbitColor: 'rgba(156, 163, 175, 0.4)',
    bodyColor: ['#9CA3AF', '#6B7280', '#4B5563'],
    glowColor: 'rgba(156, 163, 175, 0.2)',
    description: '水星是距离太阳最近的行星。由于缺乏大气层的保护和调节，水星表面温差极为剧烈，向阳面极其炽热，而背阳面则极为冰冷。水星表面布满了类似月球的环形山。',
    funFacts: [
      '水星是太阳系中公转速度最快的行星，时速达17万公里。',
      '水星上的一天（一个昼夜交替周期，自转公转共振）相当于地球上的176天！',
      '科学家在水星两极一些永久阴影的陨石坑中发现了冰。'
    ],
    atmosphere: [
      { name: '氧气 (O₂)', percentage: '42.0%' },
      { name: '钠 (Na)', percentage: '29.0%' },
      { name: '氢气 (H₂)', percentage: '22.0%' },
      { name: '氦气 (He)', percentage: '6.0%' }
    ],
    structure: {
      core: '巨大金属核：半径约2000公里，大部分为铁，占水星体积的60%以上。',
      mantle: '硅酸盐地幔：厚度仅为数几百公里。',
      crustOrAtmosphere: '浅薄地壳与外逸层：地壳富含硅酸盐，暴露在外逸层超稀薄气体中。'
    }
  },
  {
    id: 'venus',
    name: '金星',
    englishName: 'Venus',
    type: 'terrestrial',
    mass: '4.867 x 10^24 kg',
    massRatio: 0.815,
    diameter: 12104,
    diameterRatio: 0.95,
    distFromSun: 0.723,
    distFromSunKm: '1.082 亿公里',
    orbitalPeriod: 224.7,
    orbitalPeriodText: '225 天',
    rotationPeriod: -5832.5, // 243 days retrograde
    rotationPeriodText: '243 天 (逆向自转)',
    orbitalSpeed: 35.02,
    gravity: 8.87,
    gravityRatio: 0.9,
    temperature: '约 462°C (常年恒定)',
    moonsCount: 0,
    moonsList: [],
    tilt: 177.3,
    inclination: 3.39,
    orbitColor: 'rgba(251, 191, 36, 0.4)',
    bodyColor: ['#FBBF24', '#D97706', '#92400E'],
    glowColor: 'rgba(251, 191, 36, 0.4)',
    description: '金星是离地球最近的行星，体积大小与地球相近。但由于其极其浓厚的高压二氧化碳大气和强烈的温室效应，金星成为了太阳系中最炽热的行星，地表足以融化铅。',
    funFacts: [
      '金星自转方向与大多数行星相反，在金星上太阳是从西边升起、东边落下。',
      '金星的公转周期是225天，自转周期却是243天，金星上的“一日”比“一年”还要长！',
      '金星上高空常下着极度腐蚀性的硫酸雨，但酸雨在落到地面之前就因为高温蒸发了。'
    ],
    atmosphere: [
      { name: '二氧化碳 (CO₂)', percentage: '96.5%' },
      { name: '氮气 (N₂)', percentage: '3.5%' },
      { name: '二氧化硫 (SO₂)', percentage: '150 ppm' },
      { name: '氩气 (Ar)', percentage: '70 ppm' }
    ],
    structure: {
      core: '金属核心：直径约6000公里的液态铁镍核心。',
      mantle: '岩石地幔：富含硅酸盐，厚度约3000公里。',
      crustOrAtmosphere: '火山岩地壳：厚度约10-30公里。大气压是地球的92倍！'
    }
  },
  {
    id: 'earth',
    name: '地球',
    englishName: 'Earth',
    type: 'terrestrial',
    mass: '5.972 x 10^24 kg',
    massRatio: 1.0,
    diameter: 12742,
    diameterRatio: 1.0,
    distFromSun: 1.0,
    distFromSunKm: '1.496 亿公里',
    orbitalPeriod: 365.25,
    orbitalPeriodText: '365.25 天 (1 年)',
    rotationPeriod: 23.93,
    rotationPeriodText: '24 小时 (1 天)',
    orbitalSpeed: 29.78,
    gravity: 9.81,
    gravityRatio: 1.0,
    temperature: '-89°C 至 58°C (平均 15°C)',
    moonsCount: 1,
    moonsList: ['月球 (Moon)'],
    tilt: 23.44,
    inclination: 0,
    orbitColor: 'rgba(59, 130, 246, 0.5)',
    bodyColor: ['#3B82F6', '#10B981', '#1E3A8A'],
    glowColor: 'rgba(59, 130, 246, 0.5)',
    description: '地球是我们的家园，也是目前已知宇宙中唯一存在生命的星球。它地表约71%覆盖着液态水海洋，拥有富含氧气的活跃大气层，液态外核形成的磁场保护着地表生命免受宇宙辐射。',
    funFacts: [
      '地球是太阳系中密度最高的行星。',
      '地球磁场是由地核中液态铁镍流动的“发电机效应”产生的。',
      '地球并不是完美的球体，由于自转离心力，地球在赤道部位稍微鼓起，呈扁球体。'
    ],
    atmosphere: [
      { name: '氮气 (N₂)', percentage: '78.08%' },
      { name: '氧气 (O₂)', percentage: '20.95%' },
      { name: '氩气 (Ar)', percentage: '0.93%' },
      { name: '二氧化碳 (CO₂)', percentage: '0.04%' }
    ],
    structure: {
      core: '核心：分为固态铁镍内核心与液态外核心（制造地球磁场）。',
      mantle: '地幔：占地球体积84%，由半固态铁镁硅酸盐岩石组成，具有热对流。',
      crustOrAtmosphere: '地壳：固态岩石圈，分为板块并在不断漂移运动。'
    }
  },
  {
    id: 'mars',
    name: '火星',
    englishName: 'Mars',
    type: 'terrestrial',
    mass: '6.417 x 10^23 kg',
    massRatio: 0.107,
    diameter: 6779,
    diameterRatio: 0.53,
    distFromSun: 1.524,
    distFromSunKm: '2.279 亿公里',
    orbitalPeriod: 687,
    orbitalPeriodText: '687 天',
    rotationPeriod: 24.62,
    rotationPeriodText: '24.6 小时',
    orbitalSpeed: 24.08,
    gravity: 3.71,
    gravityRatio: 0.38,
    temperature: '-143°C 至 35°C (平均 -63°C)',
    moonsCount: 2,
    moonsList: ['火卫一 (Phobos)', '火卫二 (Deimos)'],
    tilt: 25.19,
    inclination: 1.85,
    orbitColor: 'rgba(239, 68, 68, 0.4)',
    bodyColor: ['#EF4444', '#B91C1C', '#7F1D1D'],
    glowColor: 'rgba(239, 68, 68, 0.3)',
    description: '火星因地表分布着赤铁矿（氧化铁）而呈红色，被称为“红色星球”。它拥有稀薄的大气、类似地球的四季交替和自转周期，表面有太阳系最大的火山（奥林匹斯山）和巨大的峡谷。',
    funFacts: [
      '奥林匹斯山高度达22公里，是喜马拉雅山珠穆朗玛峰的三倍高！',
      '两极覆盖着主要由干冰（二氧化碳冰）和水冰构成的冰帽，它们会随着季节膨胀和收缩。',
      '火星的重力仅为地球的38%，这意味着一个在地球上重100斤的人到火星上只有38斤。'
    ],
    atmosphere: [
      { name: '二氧化碳 (CO₂)', percentage: '95.32%' },
      { name: '氮气 (N₂)', percentage: '2.6%' },
      { name: '氩气 (Ar)', percentage: '1.9%' },
      { name: '氧气 (O₂)', percentage: '0.13%' }
    ],
    structure: {
      core: '金属核：主要是铁与硫，直径约1500-2100公里，已基本凝固。',
      mantle: '岩石地幔：静止的硅酸盐地幔，没有明显的板块漂移。',
      crustOrAtmosphere: '富铁地壳：厚度为10-50公里，表层覆盖着细碎的红色富铁沙尘。'
    }
  },
  {
    id: 'jupiter',
    name: '木星',
    englishName: 'Jupiter',
    type: 'gas_giant',
    mass: '1.898 x 10^27 kg',
    massRatio: 317.8,
    diameter: 139820,
    diameterRatio: 11.0,
    distFromSun: 5.203,
    distFromSunKm: '7.785 亿公里',
    orbitalPeriod: 4333,
    orbitalPeriodText: '11.86 年',
    rotationPeriod: 9.92,
    rotationPeriodText: '9.9 小时 (自转极快)',
    orbitalSpeed: 13.07,
    gravity: 24.79,
    gravityRatio: 2.53,
    temperature: '约 -108°C (云顶)',
    moonsCount: 95,
    moonsList: ['木卫一 (Io)', '木卫二 (Europa)', '木卫三 (Ganymede)', '木卫四 (Callisto) 等'],
    tilt: 3.13,
    inclination: 1.30,
    orbitColor: 'rgba(245, 158, 11, 0.4)',
    bodyColor: ['#F59E0B', '#D97706', '#78350F'],
    glowColor: 'rgba(245, 158, 11, 0.3)',
    description: '木星是太阳系中最大的行星，质量是其他所有行星合起来的2.5倍。木星是一颗气态巨行星，表面有红白相间的云带，最引人瞩目的是已存在了数百年的大型逆时针风暴“大红斑”。',
    funFacts: [
      '木星引力极大，常将飞向太阳系内侧的彗星吸引撞击或抛射出去，堪称地球的“太空盾牌”。',
      '木卫三甘尼美德是太阳系中最大的卫星，甚至比水星还要大。',
      '木星由于自转极快（不足10小时一周），它在赤道方向上的离心力使得其外观有明显的扁平化。'
    ],
    atmosphere: [
      { name: '氢气 (H₂)', percentage: '89.8%' },
      { name: '氦气 (He)', percentage: '10.2%' },
      { name: '甲烷 (CH₄)', percentage: '0.3%' },
      { name: '氨 (NH₃)', percentage: '0.02%' }
    ],
    structure: {
      core: '密集岩石核心：可能是高密度的硅酸盐和铁，或者是溶解的高密度超临界液态。',
      mantle: '金属氢海洋：极强高压使氢呈现液态金属状态，极具导电性，产生超强磁场。',
      crustOrAtmosphere: '液态与气态外层：由液态氢过渡到浓厚的多层彩色氨云大气。'
    }
  },
  {
    id: 'saturn',
    name: '土星',
    englishName: 'Saturn',
    type: 'gas_giant',
    mass: '5.683 x 10^26 kg',
    massRatio: 95.2,
    diameter: 116460,
    diameterRatio: 9.1,
    distFromSun: 9.582,
    distFromSunKm: '14.33 亿公里',
    orbitalPeriod: 10759,
    orbitalPeriodText: '29.45 年',
    rotationPeriod: 10.66,
    rotationPeriodText: '10.7 小时',
    orbitalSpeed: 9.69,
    gravity: 10.44,
    gravityRatio: 1.06,
    temperature: '约 -139°C (云顶)',
    moonsCount: 146,
    moonsList: ['土卫六 (Titan)', '土卫二 (Enceladus)', '土卫一 (Mimas) 等'],
    tilt: 26.73,
    inclination: 2.49,
    orbitColor: 'rgba(217, 119, 6, 0.4)',
    bodyColor: ['#FBBF24', '#F59E0B', '#B45309'],
    glowColor: 'rgba(217, 119, 6, 0.25)',
    description: '土星以其极其壮丽、宽广而明亮的行星环系统而举世闻名。行星环主要由无数微小的冰块、岩石颗粒及尘埃组成。土星也是密度最低的行星，其比重甚至小于水。',
    funFacts: [
      '土星的平均密度只有0.69 g/cm³。如果有一个足够大的水槽，土星可以稳稳地漂浮在水面上！',
      '土星巨大的环厚度仅仅约10米开外，宽度却从地表延伸出数十万公里，十分纤薄。',
      '土卫六泰坦是太阳系中唯一拥有浓厚大气层和液态烃湖（液态甲烷和乙烷）的卫星。'
    ],
    atmosphere: [
      { name: '氢气 (H₂)', percentage: '96.3%' },
      { name: '氦气 (He)', percentage: '3.25%' },
      { name: '甲烷 (CH₄)', percentage: '0.45%' },
      { name: '氨 (NH₃)', percentage: '0.01%' }
    ],
    structure: {
      core: '小岩石混合核心：处于极高温和超重压下的岩石与冰核。',
      mantle: '液态金属氢：与木星类似，厚度相对薄一些。',
      crustOrAtmosphere: '分子氢外层：逐渐转为气态，多为氢氦混合物。'
    }
  },
  {
    id: 'uranus',
    name: '天王星',
    englishName: 'Uranus',
    type: 'gas_giant',
    mass: '8.681 x 10^25 kg',
    massRatio: 14.5,
    diameter: 50724,
    diameterRatio: 4.0,
    distFromSun: 19.201,
    distFromSunKm: '28.71 亿公里',
    orbitalPeriod: 30687,
    orbitalPeriodText: '84 年',
    rotationPeriod: -17.24, // 17.2 hours retrograde
    rotationPeriodText: '17.2 小时 (逆向自转)',
    orbitalSpeed: 6.81,
    gravity: 8.69,
    gravityRatio: 0.89,
    temperature: '约 -197°C 至 -224°C',
    moonsCount: 28,
    moonsList: ['天卫三 (Titania)', '天卫四 (Oberon)', '天卫五 (Miranda) 等'],
    tilt: 97.77,
    inclination: 0.77,
    orbitColor: 'rgba(34, 211, 238, 0.4)',
    bodyColor: ['#A5F3FC', '#22D3EE', '#0891B2'],
    glowColor: 'rgba(34, 211, 238, 0.3)',
    description: '天王星是一颗冰巨星，由于大气中富含甲烷气，吸收了红光使整颗星体呈现优雅的淡蓝色。最独特的是其赤道面与公转黄道面呈98度交角，几乎是“躺在轨道上横滚自转”的。',
    funFacts: [
      '天王星在太阳系里拥有极低的大气层温度记录（-224°C）。',
      '由于它几乎是躺着旋转的，它的两极在公转中会轮流指向太阳，这意味着一个极昼或极夜长达42个地球年！',
      '天王星也拥有一套暗淡的、在侧面直立环绕它的细微星环环系统。'
    ],
    atmosphere: [
      { name: '氢气 (H₂)', percentage: '82.5%' },
      { name: '氦气 (He)', percentage: '15.2%' },
      { name: '甲烷 (CH₄)', percentage: '2.3%' },
      { name: '重氘化物', percentage: '148 ppm' }
    ],
    structure: {
      core: '硅酸盐岩石与铁镍核：体积大小与地球相当。',
      mantle: '水、氨和甲烷冰：由高压下的水、氨和甲烷液体充当的“热冰地幔”，极其致密。',
      crustOrAtmosphere: '氢氦甲烷大气表层：甲烷形成了具有吸收红光的优雅浅蓝色反射。'
    }
  },
  {
    id: 'neptune',
    name: '海王星',
    englishName: 'Neptune',
    type: 'gas_giant',
    mass: '1.024 x 10^26 kg',
    massRatio: 17.15,
    diameter: 49244,
    diameterRatio: 3.88,
    distFromSun: 30.07,
    distFromSunKm: '44.95 亿公里',
    orbitalPeriod: 60190,
    orbitalPeriodText: '164.8 年',
    rotationPeriod: 16.11,
    rotationPeriodText: '16.1 小时',
    orbitalSpeed: 5.43,
    gravity: 11.15,
    gravityRatio: 1.14,
    temperature: '约 -201°C 至 -218°C',
    moonsCount: 16,
    moonsList: ['海卫一 (Triton)', '海卫二 (Nereid) 等'],
    tilt: 28.32,
    inclination: 1.77,
    orbitColor: 'rgba(59, 130, 246, 0.4)',
    bodyColor: ['#93C5FD', '#3B82F6', '#1D4ED8'],
    glowColor: 'rgba(59, 130, 246, 0.45)',
    description: '海王星是距离太阳最遥远的冰巨星。由于高空高浓度的甲烷呈现深邃蔚蓝色。海王星具有全太阳系中最猛烈的风暴天气，狂风时速可达2100公里，并有一个神秘的“大暗斑”风暴。',
    funFacts: [
      '由于海王星距离极为遥远，它是第一个并非通过肉眼观测直接发现、而是纯粹通过数学方程式计算出轨道后在望远镜中指明并发现的行星！',
      '海卫一崔顿是太阳系唯一逆行轨道的大卫星，原本是外柯伊伯带的天体，后被捕获。',
      '海王星释放的热量是它从太阳接收热量的2.61倍，这表明它内部拥有强烈的自发动力热流。'
    ],
    atmosphere: [
      { name: '氢气 (H₂)', percentage: '80.0%' },
      { name: '氦气 (He)', percentage: '19.0%' },
      { name: '甲烷 (CH₄)', percentage: '1.5%' },
      { name: '乙烷', percentage: '1.5 ppm' }
    ],
    structure: {
      core: '硅酸盐岩石与金属核：约地球的1.2倍质量。',
      mantle: '稠密的超临界流体：由水、氨和甲烷组成的流动高温极压导电层。',
      crustOrAtmosphere: '气态外层大气：主要成分为氢、氦、及一定气态甲烷。'
    }
  },
  {
    id: 'pluto',
    name: '冥王星',
    englishName: 'Pluto',
    type: 'dwarf',
    mass: '1.303 x 10^22 kg',
    massRatio: 0.0022,
    diameter: 2376,
    diameterRatio: 0.18,
    distFromSun: 39.48,
    distFromSunKm: '59.06 亿公里',
    orbitalPeriod: 90560,
    orbitalPeriodText: '248 年',
    rotationPeriod: -153.3, // 6.4 days retrograde
    rotationPeriodText: '6.4 天 (逆向自转)',
    orbitalSpeed: 4.74,
    gravity: 0.62,
    gravityRatio: 0.06,
    temperature: '约 -223°C 至 -233°C',
    moonsCount: 5,
    moonsList: ['冥卫一 (Charon)', '冥卫二 (Nix)', '冥卫三 (Hydra) 等'],
    tilt: 122.53,
    inclination: 17.16, // Highly inclined!
    orbitColor: 'rgba(139, 92, 246, 0.4)',
    bodyColor: ['#DDD6FE', '#C084FC', '#7C3AED'],
    glowColor: 'rgba(139, 92, 246, 0.2)',
    description: '冥王星曾被认为是第九大行星，现分类为矮行星（柯伊伯带最大的已知天体之一）。它由大面积冰和岩石构成，有着极陡的、倾角很大的高椭圆轨道。新视野号飞掠时在其表面发现了一个巨大的心形淡色氮冰平原。',
    funFacts: [
      '冥王星具有惊人的 orbital tilt (倾角达17度) 和偏心率。这导致在其248年周期中有些时候它会比海王星还要靠近太阳！',
      '冥王星表面的巨大心形平原被称为“汤博区”（Tombaugh Regio），以纪念其发现者克兰德·汤博。',
      '冥王星和其最大的卫星卡戎（Charon）质量比达8:1，重力相互锁定结成“双矮行星”绕公共质心偏转。'
    ],
    atmosphere: [
      { name: '氮气 (N₂)', percentage: '99%' },
      { name: '甲烷 (CH₄)', percentage: '0.25%' },
      { name: '一氧化碳 (CO)', percentage: '0.05%' }
    ],
    structure: {
      core: '岩石内核：占比达70%深层质量，周围由冷冰壳包裹。',
      mantle: '水冰地幔：可能在深层地幔中含有一层极度咸硬的液态海洋。',
      crustOrAtmosphere: '冰冻氮表层：夹杂着干冰和一氧化碳等混合冰尘，以及稀薄季节性大气。'
    }
  }
];

export const TEACHING_LESSONS: TeachingLesson[] = [
  {
    id: 'lesson_overview',
    title: '太阳系概览',
    icon: 'Orbit',
    description: '走进我们所在的太阳系，了解行星群如何围绕太阳这一绝对核心按规律运转。',
    setup: {
      pitch: 45,
      yaw: 135,
      zoom: 1.0,
      orbitScale: 'schematic',
      sizeScale: 'schematic',
      timeScale: 1.5,
      selectedId: 'sun',
      showGrid: true,
    },
    explanationPoints: [
      '太阳是太阳系的唯一恒星，质量占比接近99.86%，提供支撑系统的引力来源。',
      '八大行星由内而外依次是：水、金、地、火、木、土、天王、海王，以及矮行星冥王星。',
      '公转方向所有行星都是相同的（逆时针，从北极俯视）。'
    ]
  },
  {
    id: 'lesson_relative_scales',
    title: '行星体积大小对比',
    icon: 'Scale',
    description: '直观感受气态巨行星与类地行星的恐怖体量差距。将展示“真实体积缩放”比例。',
    setup: {
      pitch: 10,
      yaw: 180,
      zoom: 1.5,
      orbitScale: 'schematic',
      sizeScale: 'realistic',
      timeScale: 0.5,
      selectedId: 'jupiter',
      showGrid: false,
    },
    explanationPoints: [
      '木星是最大的行星，其直径是地球的11倍，体积可以装下1300个地球。',
      '四大内行星（水、金、地、火）为“类地岩石行星”，体积极小。',
      '四大外行星（木、土、天王、海王）为“气态或冰巨行星”，身躯极其庞大。'
    ]
  },
  {
    id: 'lesson_kepler_laws',
    title: '开普勒定律与速差',
    icon: 'Activity',
    description: '探秘为何内行星极其迅速，而外围的冰行星动辄上百年才公转一圈。',
    setup: {
      pitch: 60,
      yaw: 45,
      zoom: 1.2,
      orbitScale: 'schematic',
      sizeScale: 'schematic',
      timeScale: 4.0,
      selectedId: 'mercury',
      showGrid: true,
    },
    explanationPoints: [
      '开普勒第三定律：行星公转周期的平方与轨道半长轴的立方成正比。',
      '水星距离太阳最近，绕行一圈仅需88天，速度可达47km/s。',
      '海王星距离太阳十分遥远，完成一次公转足足需要165个地球年！'
    ]
  },
  {
    id: 'lesson_inclination',
    title: '黄道面与转盘高度',
    icon: 'Compass',
    description: '通过将视角切至“侧向水平”，了解行星轨道是否在同一平面，突出冥王星的独特倾角。',
    setup: {
      pitch: 5,
      yaw: 90,
      zoom: 0.8,
      orbitScale: 'schematic',
      sizeScale: 'schematic',
      timeScale: 1.0,
      selectedId: 'pluto',
      showGrid: true,
    },
    explanationPoints: [
      '大部分主要行星基本上都在同一个平面（黄道面）中运转，轨道的倾角极。',
      '水星带有7度的倾角，而矮行星冥王星的轨道倾斜角度高达17.16度。',
      '这种离心率和高倾角意味着冥王星有些年限可以偏转下潜、比海王星更靠近太阳中心！'
    ]
  }
];

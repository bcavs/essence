// Brass miniatures for the shop counter. Shapes are in local 256-unit coordinates.
export function portrait(index) {
  const i = ((Math.trunc(index || 0) % 4) + 4) % 4
  const prefix = 'visitor' + i + '-'
  const ink = '#301d24', cream = '#fff4cd'
  const ref = key => 'url(#' + prefix + key + ')'
  const paint = key => key.startsWith('#') || key === 'none' ? key : ref(key)
  const shape = (d,fill,stroke=ink,width=2.8) =>
    '<path d="' + d + '" fill="' + paint(fill) + '" stroke="' + paint(stroke) + '" stroke-width="' + width + '"/>'
  const line = (d,col=ink,w=2.1) => shape(d,'none',col,w)
  const wash = (d,col) => shape(d,col,'none')
  const oval = (x,y,a,b,fill,stroke='none',w=2) =>
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + paint(fill) + '" stroke="' + paint(stroke) + '" stroke-width="' + w + '"/>'
  const dot = (x,y,r,fill,stroke,w) => oval(x,y,r,r,fill,stroke,w)
  const group = (transform,art) => '<g transform="' + transform + '">' + art + '</g>'
  const star = (x,y,s,fill=cream) => group('translate('+x+' '+y+') scale('+s+')',wash('M0 -11 Q1 -2 8 0 Q1 1 0 11 Q-1 1 -8 0 Q-1 -2 0 -11Z',fill))
  const stops = a=>a.map((c,n)=>'<stop offset="'+n/(a.length-1)+'" stop-color="#'+c+'"/>').join('')
  const gradient = (name,...colors) => '<linearGradient id="'+prefix+name+'" x1="14%" x2="77%" y1="0%" y2="100%">'+stops(colors)+'</linearGradient>'
  const radial = (name,...colors) => '<radialGradient id="'+prefix+name+'" cx="40%" cy="38%" r="67%">'+stops(colors)+'</radialGradient>'
  const skies = [
    ['a4ece2','429899','125465','062b3e'],
    ['ffebb6','f2b866','c27841','743334'],
    ['ffe4cb','f7b491','bb6877','53375a'],
    ['fff0ac','f8ac4e','b64724','572635']
  ]
  const skins = [
    ['ffddb1','eeaf80','ca7559','8a433d'],
    ['ffe2b8','fac390','df805a','a34d41'],
    ['de955d','b86643','8e4232','59242b'],
    ['ffce98','ee9964','c36950','8c403e']
  ]
  const defs = [
    '<clipPath id="'+prefix+'window"><circle cx="128" cy="128" r="118"/></clipPath>',
    gradient('brass','784315','e6a448','fff1ad','ad5e24','532e19','db9441','fff0a2','743714'),
    gradient('gold','fffaac','efb653','b05a1e','ffd57d'),
    gradient('pearl','fffad9','dbd9c4','96a9ac','586f81'),
    gradient('teal','49bb9e','1e806b','134f50','132d40'),
    gradient('navy','426882','234665','172d4b','111a33'),
    gradient('rust','ff9940','d84a27','94252a','59182b'),
    gradient('leather','d79753','984727','51242a'),
    gradient('ginger','ffbe58','d55f1e','983516','4b1f23'),
    gradient('rose','ffdf8e','fc7858','ca3c51'),
    gradient('hair','6d3a31','3f2224','281624','160f20'),
    gradient('lens','9ff9e0','2bbfc2','0b7087','112d46'),
    radial('sky',...skies[i]), radial('skin',...skins[i])
  ].join('')
  function eye(x,y,scale,iris,female=false,tilt=0){
    return group('translate('+x+' '+y+') rotate('+tilt+') scale('+scale+')',
      oval(0,1,12,8,'#9a483a')+
      shape('M-12 1 Q-3 -13 12 -1 Q6 9 -5 7 Q-11 6 -12 1Z','#fff8de',ink,1.4)+
      dot(2,0,6.9,iris,ink,1.5)+dot(3,-.3,4.6,'#151627')+dot(.2,-3.2,2.25,'#fff')+
      line('M-12 1 Q-3 -13 12 -1',ink,female?3.9:3)+
      (female?wash('M-12 2 L-17 -6 L-9 -3 L-3 -6Z',ink):''))
  }

  function mara(){
    return [
      // Long salt-white curls and a sturdy sea coat.
      shape('M63 93 Q44 116 50 148 Q28 169 50 187 Q38 212 79 215 L180 210 Q214 205 199 169 Q218 143 194 113 L184 73Z','pearl'),
      shape('M65 138 Q42 144 46 164 Q52 153 64 156 Q29 185 74 202 L89 163Z','pearl'),
      line('M46 180 Q50 199 80 188 M191 142 Q208 160 187 185 M59 151 Q50 148 51 139','#63788c',3.8),
      shape('M8 260 Q21 206 53 198 L91 178 L153 177 L199 195 Q232 204 246 260Z','navy'),
      shape('M39 208 L72 171 L105 195 L132 253 L81 230 L93 215Z','navy'),
      shape('M150 248 L173 187 L202 182 L216 211 L182 218 L188 226Z','navy'),
      line('M46 205 L91 217 M179 215 L209 206 M75 228 L113 249','#d7af67',3),
      shape('M93 160 L92 188 L143 223 L167 191 L155 155Z','#b86d50'),
      shape('M81 177 Q109 197 154 196 L174 178 L179 200 L139 240 Q89 216 81 177Z','rust'),
      line('M92 191 Q111 210 161 209 M120 220 L151 222','#ffae57',3),
      // A softly squared face, a wind-reddened cheek and a hooked nose.
      shape('M80 76 Q120 53 173 79 Q194 93 187 122 Q197 154 171 175 Q157 193 134 188 Q109 185 91 165 L76 144 Q57 117 80 76Z','skin'),
      wash('M92 86 Q127 98 182 92 L187 110 Q142 95 99 114 L95 134 L80 132Z','#be704d'),
      shape('M80 125 Q61 104 57 126 Q54 142 76 151 L89 145','#dd926e',ink,2),
      line('M65 126 Q76 122 78 139 Q67 133 71 142','#8a433d',2.7),
      oval(112,139,15,8,'#e98867'),oval(178,132,8,6,'#dd7a5d'),
      eye(117,120,1.04,'#2d8b83',true,-4),
      eye(172,115,.84,'#2d8b83',true,6),
      shape('M96 111 Q111 92 133 105 Q133 112 125 109 Q111 104 96 111Z','pearl','#704340',1.4),
      shape('M157 102 Q175 90 185 107 Q175 101 160 108Z','pearl','#704340',1.4),
      line('M103 119 L96 116 M104 124 L96 127 M111 130 Q123 135 130 123 M164 123 Q175 129 180 123 M131 99 L149 98','#a95942',1.8),
      shape('M149 115 Q152 128 161 135 Q167 144 150 144 L143 141 Q138 139 140 136','#e99469','#904438',2.2),
      line('M151 130 L155 136','#ffcf90',2.8),
      line('M121 148 Q115 154 121 160 M169 145 Q174 151 170 157 M129 164 Q145 174 157 167','#b66750',2),
      shape('M124 151 Q145 162 166 149 Q149 173 124 151Z','#923534','#642733',1.5),
      line('M132 155 Q144 160 158 154','#ffe3c0',2.5),
      // Side-swept silver hair and brass hoop.
      shape('M65 119 Q53 87 87 69 L138 76 Q127 101 94 110 Q89 132 82 143 Q82 120 65 119Z','pearl'),
      line('M78 112 Q84 97 109 94 M85 119 Q97 104 108 103','#ffffe1',3),
      oval(70,156,10,14,'none',ink,7),oval(70,156,10,14,'none','gold',4.2),dot(70,144,4,'gold'),
      // The watch cap's folded top, piping and brass river-star badge.
      shape('M54 104 Q41 90 42 72 Q20 57 52 41 Q86 18 142 28 Q177 31 193 54 Q201 63 185 80 L84 103Z','navy'),
      line('M49 73 Q74 49 107 47 L87 54 M76 41 Q119 28 164 42 M164 50 L176 61','#527c95',3.8),
      shape('M51 89 Q107 58 184 62 L183 85 Q108 80 61 110Z','navy'),
      line('M56 93 Q116 63 183 66 M61 103 Q124 75 179 78','gold',3.4),
      shape('M78 95 Q154 70 193 77 Q218 83 192 95 Q150 89 78 95Z','navy'),
      line('M106 91 Q155 84 192 92 L200 88','#dca656',2.9),
      dot(74,91,6,'gold',ink),dot(142,65,16,'gold',ink),dot(142,65,11,'navy'),star(142,65,.95),
      dot(84,205,5,'gold',ink)
    ].join('')
  }


  function pip(){
    return [
      // Tousled copper hair and the mail satchel.
      shape('M72 75 Q42 83 51 117 Q29 136 47 159 L62 150 Q41 183 79 184 L102 163 L189 100 L158 55Z','ginger'),
      line('M57 115 Q36 138 46 148 M58 170 Q66 156 79 154','#ec8937',3),
      shape('M26 253 Q20 212 73 196 L100 182 L164 183 Q220 189 233 256Z','teal'),
      shape('M87 156 L84 194 L147 217 L162 157Z','skin'),
      wash('M92 153 L148 159 L144 201 Q123 203 95 181Z','#944532'),
      shape('M72 169 Q110 191 171 188 L181 204 Q152 213 147 231 Q95 220 61 194Z','gold'),
      line('M88 188 Q112 206 167 199 M81 199 L134 218','#ac4e21',2.7),
      shape('M24 231 Q34 203 60 191 L100 227 L61 242Z','teal'),
      shape('M67 197 L83 188 Q130 213 194 243 L165 256 Q94 227 67 197Z','leather'),
      line('M78 196 L168 247 M101 201 L184 244','#ffc369',1.8),
      shape('M104 213 L121 206 L137 218 L128 232 L106 226Z','gold'),
      line('M116 212 L111 223 L126 227 L131 221 L120 215','#78351c',3),
      // Long jaw, ears, lifted brows and a toothy grin.
      shape('M72 82 Q128 53 182 89 Q198 99 186 129 Q185 168 164 181 Q152 192 132 184 Q99 174 87 150 L71 142Z','skin'),
      shape('M80 119 Q52 102 56 124 Q61 147 83 145 L90 134','#ec9864',ink,2),
      line('M64 120 Q71 115 77 132 L68 129','#9c4234',3),
      oval(112,135,15,8,'#f59a6c'),oval(177,132,8,5,'#e68660'),
      eye(120,116,1.12,'#4d9471',false,-5),
      eye(172,112,.94,'#4d9471',false,5),
      shape('M101 104 Q110 86 133 98 Q135 102 129 103 Q116 98 101 104Z','#80341b','#542617',1.5),
      shape('M160 98 Q177 83 187 101 Q177 96 163 102Z','#80341b','#542617',1.5),
      shape('M151 112 Q160 130 167 132 Q166 138 151 139 L144 136','#ef9365','#ae513a',2.1),
      line('M158 128 L161 132','#ffdc9f',2.8),
      shape('M119 145 Q142 155 172 142 Q164 167 146 167 Q130 166 119 145Z','#71242a','#512024',1.8),
      wash('M124 148 Q143 156 168 145 L164 152 Q144 160 128 153Z','#fff7d9'),
      wash('M136 162 Q147 157 155 163 Q143 167 136 162Z','#fb8073'),
      line('M116 148 L123 142 M142 173 Q155 176 160 170','#bd6445',1.5),
      [[106,134],[112,138],[118,132],[129,135],[133,129],[138,134],[175,131],[179,137],[174,137]].map(([x,y])=>dot(x,y,1.68,'#a05232')).join(''),
      // A jaunty cap, bird feather and wing badge.
      shape('M61 108 Q69 118 73 115 L81 143 L91 127 Q93 118 89 108 Q104 114 114 91 Q128 96 146 74 L75 73Z','ginger'),
      shape('M54 85 Q49 107 67 117 Q63 101 82 95 Q103 97 107 73Z','ginger'),
      line('M61 103 Q75 91 87 90 M86 118 L86 108','#ffb551',3),
      shape('M47 78 Q28 78 40 58 Q64 35 126 32 Q155 11 163 44 L181 69 L74 92Z','teal'),
      line('M53 61 Q88 36 123 40 L136 37 M114 51 Q136 48 148 36','#66c39a',3),
      shape('M53 82 Q114 48 176 49 L184 66 Q101 68 69 96Z','leather'),
      line('M78 78 Q126 55 176 53 M94 81 Q123 68 165 64','#ffbd63',2.5),
      shape('M40 91 Q88 74 165 63 Q207 47 209 62 Q180 96 97 88 Q64 88 40 100Z','teal'),
      line('M56 90 Q105 76 164 71 Q190 68 197 62','#69c9a3',3),
      shape('M104 69 Q87 23 38 58 Q49 53 60 62 L69 55 L66 66 Q78 76 104 69Z','gold'),
      line('M102 68 Q77 46 46 56 M85 57 L77 60 M85 57 L83 51','#98531f',2.3),
      dot(100,68,12,'gold',ink,2.9),dot(100,68,7,'teal',ink),star(100,68,.55)
    ].join('')
  }


  function sorrel(){
    function flower(x,y,r,angle,fill){
      const offset = 'translate('+x+' '+y+') rotate('+angle+') scale('+r+')'
      return group(offset,Array.from({length:6},(_,j)=>group('rotate('+j*60+')',
        shape('M0 1 Q-15 -13 -5 -19 Q6 -25 9 -14 Q10 -8 0 1Z',fill,'#552429',1.4)
      )).join('')+dot(0,0,6.5,'gold','#743620',1.5)+dot(-2,-2,2.7,cream))
    }
    return [
      // Spring curls, a puff and a few flyaways in the back.
      shape('M57 97 Q19 64 56 45 Q65 18 90 30 Q111 0 134 24 Q144 16 159 35 Q188 34 188 55 Q213 57 203 84 Q220 108 198 120 Q221 144 196 163 Q207 185 178 192 L78 199 Q54 214 44 188 Q18 181 30 156 Q7 131 31 115 Q23 86 57 97Z','hair'),
      line('M52 99 Q37 83 44 74 M69 52 Q84 30 93 53 Q94 62 86 55 M113 35 Q117 19 135 34 M40 132 Q20 145 45 155 M179 46 Q196 56 184 70 M169 37 Q161 28 152 34','#8a503b',3.6),
      // A linen blouse, gardener's apron and pendant.
      shape('M23 253 Q17 206 65 197 L99 183 L155 179 L199 192 Q232 196 246 252Z','pearl'),
      shape('M96 147 L98 173 Q98 190 73 194 Q97 218 143 221 Q170 217 180 189 Q159 188 157 172 L158 160Z','skin'),
      wash('M97 156 L158 168 L166 187 Q119 205 96 167Z','#61322e'),
      shape('M79 184 Q87 201 108 218 L166 216 L175 187 L195 193 L200 251 L68 253 L53 192Z','teal'),
      line('M65 194 Q78 202 88 223 L176 221 L189 193','#6acd9e',2.8),
      dot(86,218,5,'gold',ink),dot(178,218,5,'gold',ink),
      line('M93 181 Q116 205 144 206 Q166 196 169 188','gold',2.6),
      shape('M143 198 L151 207 L143 216 L135 207Z','gold','#58291c',1.6),
      // A softly heart-shaped face, warm cheeks and bright eyes.
      shape('M66 108 Q69 51 135 55 Q189 54 190 102 Q198 116 185 131 Q188 148 171 160 Q158 180 142 182 Q113 179 93 156 Q68 129 66 108Z','skin'),
      wash('M82 86 Q129 71 160 76 Q151 100 105 111 L91 139 L80 128Z','#7d3f31'),
      shape('M83 130 Q64 110 60 132 Q65 153 84 151 L92 144','#aa593a',ink,2),
      line('M67 132 Q74 124 81 142 L73 139','#702f29',2.8),
      oval(114,137,16,7,'#bf5b43'),oval(180,133,8,5,'#a14a38'),
      eye(120,119,1.19,'#85462e',true,2),
      eye(173,114,.94,'#80422a',true,3),
      line('M105 108 Q117 100 132 110 M162 105 Q174 96 181 106','#7a342b',1.7),
      shape('M99 104 Q114 88 132 102 Q136 108 126 105 Q112 98 99 104Z','#361d20','#351822',1.4),
      shape('M159 102 Q171 89 185 102 Q178 98 162 105Z','#361d20','#351822',1.5),
      shape('M146 115 Q149 128 157 131 Q162 134 158 137 L149 140 L139 139 Q132 135 138 133','#af593e','none'),
      line('M137 134 Q136 139 142 138 L149 140 Q157 139 159 135','#64272a',2.1),
      line('M148 127 L152 133','#efad76',3.1),
      dot(114,144,1.8,'#612529'),
      shape('M125 149 Q135 151 143 148 L149 149 L156 146 L168 146 Q156 169 136 160Z','#842436','#551e27',1.5),
      wash('M131 151 Q151 154 164 148 Q149 162 131 151Z','#fff3dc'),
      line('M141 159 Q149 162 155 157','#e06a5d',2.9),
      // Curls falling forward, a long teardrop earring and flower crown.
      shape('M67 120 Q41 108 49 83 Q39 57 71 50 Q94 30 116 49 Q135 36 156 55 Q187 34 193 73 Q203 99 172 93 Q156 90 154 77 Q139 101 119 90 Q106 105 92 103 L85 132Z','hair'),
      line('M95 93 Q104 109 118 91 M128 87 Q152 90 148 72 Q144 62 139 71 M169 58 Q185 51 190 70 M185 85 Q170 96 162 80 M83 125 Q82 100 96 104','#754230',3.4),
      oval(77,157,6,10,'none','gold',3),
      shape('M77 160 Q60 182 77 182 Q94 182 77 160Z','lens','gold',2.6),
      dot(77,148,4,'gold'),
      shape('M72 98 Q38 104 31 80 Q55 71 72 98 M97 72 Q79 48 95 32 Q111 45 97 72 M111 75 Q128 48 145 53 Q142 72 111 75Z','teal','#173d36',2),
      line('M43 85 L66 95 M96 43 L97 69 M116 71 L135 58','#a9ce68',2.1),
      flower(64,106,.75,13,'#fff4cf'),flower(71,74,1.12,27,'rose'),
      flower(107,69,.98,-5,'gold'),flower(93,91,.67,21,'#fff5db'),
      flower(134,55,.59,7,'rose'),star(48,91,.56)
    ].join('')
  }


  function ivo(){
    function goggles(x,y,s){
      return group('translate('+x+' '+y+') scale('+s+')',[
        dot(-2,2,26,'leather',ink,3.4),dot(0,0,24,'brass',ink,2.6),
        dot(0,0,18.6,'lens','#562b18',3.4),
        wash('M-18 -3 Q-16 -16 0 -17 L7 -15 L-13 9Z','#a7f5e7'),
        line('M15 -8 L-6 14','#65cad0',2.4),
        star(-7,-8,.74),dot(2,-11,1.9,cream)
      ].join(''))
    }
    return [
      // Sturdy shoulders and the leather apron.
      shape('M12 244 Q18 198 61 188 L192 182 Q234 196 248 253 L16 257Z','navy'),
      shape('M49 197 Q54 180 78 173 L108 229 L183 215 L196 182 L211 193 L206 250 L63 254Z','leather'),
      line('M60 188 L82 237 M72 182 L95 229 M203 192 L199 220','#f4a653',2.6),
      dot(76,213,7,'gold',ink),dot(200,209,6,'gold',ink),
      // Tousled sideburns, broad forehead and the glassblower's goggles.
      shape('M73 174 Q34 177 38 147 L49 149 Q21 124 44 95 Q36 61 82 58 Q74 31 112 32 L99 25 Q148 14 174 47 Q205 54 195 107 L182 143Z','pearl'),
      shape('M59 105 Q55 57 102 41 Q144 25 173 55 Q200 76 185 106 Q199 133 180 165 L144 200 L81 166Z','skin'),
      wash('M69 100 Q134 89 146 89 L179 86 L185 95 L175 104 L122 97 L80 115Z','#c27050'),
      shape('M72 122 Q50 103 47 122 Q47 146 77 144Z','#e3885a',ink,2.3),
      line('M54 124 Q57 112 68 133 L61 130','#923938',3.1),
      shape('M42 83 Q74 45 181 49 L191 71 Q114 71 48 104Z','leather'),
      line('M49 88 L101 67 M50 98 L111 75','#e59d52',2.8),
      shape('M61 83 L76 76 L80 95 L66 101Z','gold'),
      shape('M134 54 Q145 46 168 51 L171 61 L137 65Z','gold'),
      goggles(113,61,1.12),goggles(170,56,.98),
      dot(141,57,4,'gold',ink,1.5),
      // Eyebrows, crow's feet and cheeks.
      oval(109,128,18,10,'#db7451'),oval(179,123,9,7,'#dd7956'),
      eye(115,113,1.08,'#446675',false,3),
      eye(171,109,.88,'#446675',false,0),
      line('M98 109 L89 105 M96 114 L89 115 M105 123 Q118 129 125 120 M164 118 Q176 122 181 116 M130 106 L133 116','#964637',1.9),
      shape('M85 102 Q98 85 112 91 Q121 90 133 101 Q136 110 128 107 Q106 96 85 102Z','pearl'),
      shape('M156 99 Q172 79 190 97 L179 96 Q174 94 159 103Z','pearl'),
      line('M95 98 Q108 91 119 97 M163 95 Q175 88 183 94','#fff7d7',2.5),
      // A long, curled beard over the apron.
      shape('M80 97 L92 131 Q128 149 147 151 L185 130 Q209 173 177 191 L189 193 Q181 216 161 211 Q169 222 161 232 L151 220 Q142 242 118 235 Q134 231 129 219 Q98 227 93 205 Q76 203 70 191 L78 193 Q51 176 69 144 L72 121Z','pearl'),
      wash('M86 148 Q90 185 125 205 Q108 204 96 193 Q103 214 120 217 Q94 219 89 199 L75 191 L80 179 L71 178Z','#65788a'),
      wash('M151 193 Q177 186 185 165 Q183 190 165 194 Q163 213 146 217Z','#788c98'),
      line('M78 175 Q73 185 95 194 M107 185 Q118 211 142 207 M138 229 Q141 219 137 214 M170 189 Q185 183 183 170','#fff6cc',3.8),
      shape('M114 154 L168 146 Q169 174 146 178 Q123 176 114 154Z','#66212b'),
      wash('M126 159 L158 155 Q154 166 142 167 Q130 167 126 159Z','#fff2df'),
      wash('M136 174 Q140 168 154 171 Q147 178 136 174Z','#e86a54'),
      shape('M144 138 Q153 125 170 131 Q187 134 190 152 Q194 158 206 142 Q210 162 196 166 Q182 175 144 149 Q125 178 100 174 Q83 172 82 154 Q88 165 101 158 Q125 133 144 138Z','pearl'),
      line('M95 166 Q114 166 130 148 M165 140 Q178 141 184 154 M107 168 Q120 167 125 160','#fffae2',3),
      shape('M141 106 Q153 101 159 127 Q175 130 166 143 Q150 156 132 143 Q123 132 139 127','#e4805c','#8b372e',2.6),
      line('M146 116 L151 132 M142 137 Q147 131 153 135','#ffc692',3),
      dot(155,138,2.2,cream)
    ].join('')
  }


  const art = [mara,pip,sorrel,ivo][i]()
  const face = i===1 || i===3 ? group('translate(256 0) scale(-1 1)',art) : art
  return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" stroke-linecap="round" stroke-linejoin="round">' +
    '<defs>'+defs+'</defs>' +
    dot(128,128,125,'brass','#210f10',4)+dot(128,128,118,'sky','#5d311c',3)+
    '<g clip-path="'+ref('window')+'">'+
    dot(128,128,109,'none','#ffde92',1)+
    star(27,118,.98)+star(218,85,.84)+star(213,158,.55)+star(227,107,.32)+star(36,161,.37)+
    face+'</g>'+
    dot(128,128,117.5,'none','#663419',3)+dot(128,128,115.5,'none','gold',1.5)+
    [0,90,180,270].map(angle=>group('rotate('+angle+' 128 128)',shape('M119 7L128 1L137 7L128 13Z','gold','#613318',1.5))).join('')+
  '</svg>'
}

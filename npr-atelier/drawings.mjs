// Independent illustrations: different compositions, anatomy, costumes and poses.
// These are not recolorings or filters of characters.mjs.
const frame=(body,{stroke='#293c45',width=3.2,defs=''}={})=>`<svg xmlns="http://www.w3.org/2000/svg" width="880" height="1280" viewBox="0 0 440 640"><defs>${defs}</defs><g stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;

const chibi=frame(`
 <path d="M151 310Q100 328 99 425L74 528 156 506 214 540 269 507 343 520 310 361 278 311Z" fill="#f6e8c7"/>
 <path d="m123 372-11 130 42-14 48 31 10-111m75-37 16 128-38-14-22 29-9-105" fill="#a7c4ba" stroke="none"/>
 <path d="m163 460-11 88-26 20 1 23 76-2 12-34-4-93m22-1 2 95 16 35 75-1-3-23-28-21-14-89" fill="#516777"/>
 <path d="m151 524 58 2-8 50-65 1zm87 1 56-3 21 52-68 5z" fill="#d5e8df"/><path d="m139 579 60 0m51 3 63-3" stroke="#d4a750" stroke-width="7"/>
 <path d="M143 327Q219 296 291 330L283 429 254 476 184 483 144 433Z" fill="#b9dcd3"/>
 <path d="m158 350 58 31 59-35-9 58-49 30-54-29z" fill="#f0f2d9" stroke="none"/>
 <path d="m165 412 105 1 11 50-59 24-63-20z" fill="#427e70"/><path d="m218 428-13 20 14 22 16-22z" fill="#f3cc6d"/>
 <path d="m158 323-39 8-23 38 37 29 39-26m110-48 36 10 24 38-38 26-36-25" fill="#efc77b"/>
 <path d="m118 381-15 40 24 28 28-37m144-30 25 40-19 29-32-34" fill="#cce5dc"/>
 <path d="m108 413-17 17 7 24 25 2 16-15m160-25 24 12 2 27-18 13-23-25" fill="#8ea9ad"/>
 <path d="m92 208-17 158 18 29 16-29z" fill="#e5f6ed"/><path d="m92 231 1 141" stroke="#fff7d6"/>
 <path d="m63 387 29-10 31 10-5 13-26-5-24 7z" fill="#f1ca75"/><path d="m92 397v59" stroke="#65524a" stroke-width="11"/><circle cx="92" cy="465" r="11" fill="#e4ba65"/>
 <path d="M302 389 365 415 359 477 309 527 259 480 252 417Z" fill="#ecc777"/><path d="m303 405 48 20-7 47-36 37-35-35-6-46z" fill="#38796d"/>
 <path d="m306 424v65m-23-43 48 0" stroke="#fbe4a4" stroke-width="9"/>
 <!-- Oversized, round face and tiny body: a new chibi drawing. -->
 <path d="M134 195Q117 121 169 93 236 66 285 107 323 142 307 204L293 267 265 305 180 307 142 265Z" fill="#cf9c58"/>
 <path d="M141 184Q149 127 222 129 293 130 302 193L294 248Q278 293 220 303 160 295 144 252Z" fill="#ffdfb2"/>
 <path d="m139 215-17-11-9 12 12 24 22 2m153-21 16-12 9 11-9 24-21 2" fill="#f7c99e"/>
 <path d="M137 205 132 162 160 119 198 106 238 109 280 128 308 169 302 212 279 188 267 157 244 183 225 147 201 181 183 155 163 192Z" fill="#f4d489"/>
 <path d="m151 149 35-26m-8 37 24-32m50 5 28 22" stroke="#fff0b8" stroke-width="5"/>
 <ellipse cx="177" cy="224" rx="14" ry="22" fill="#3d5c69" stroke="none"/><ellipse cx="266" cy="224" rx="14" ry="22" fill="#3d5c69" stroke="none"/>
 <ellipse cx="173" cy="217" rx="5" ry="8" fill="#fff6d7" stroke="none"/><ellipse cx="262" cy="217" rx="5" ry="8" fill="#fff6d7" stroke="none"/>
 <path d="m167 198 23-3m64 0 23 4" stroke="#92704b"/><path d="M207 264q14 16 29 0" fill="none" stroke="#b27a6a"/>
 <ellipse cx="157" cy="251" rx="13" ry="6" fill="#efad94" stroke="none"/><ellipse cx="285" cy="250" rx="13" ry="6" fill="#efad94" stroke="none"/>
 <path d="m142 163 13-23 66 4 62-6 17 25-50 9-29-12-30 13z" fill="#e5bb66"/>
 <path d="m220 132-13 24 15 19 16-20z" fill="#78bba2"/><path d="m218 144-4 11 7 9" stroke="#c3ebbf" stroke-width="2"/>
 <path d="m205 327 15 21 18-22" stroke="#e9bd68" stroke-width="8" fill="none"/>
`,{stroke:'#4a5355',width:3.5});

const anime=frame(`
 <!-- Long-limbed archer, sideways action pose and windblown hair. -->
 <path d="M195 151Q142 151 106 190L53 229 92 228 57 279 111 266 89 312 142 286 160 341 191 287 231 272Z" fill="#324c5c"/>
 <path d="M203 182 154 212 107 229 97 211 145 181 185 158Z" fill="#d19c7c"/>
 <path d="m151 185 18 29 39-23-15-36z" fill="#4e8174"/><path d="m104 207-24 2-12 15 8 14 25-5 11-11" fill="#e5b592"/>
 <path d="m204 181 35 11 57 5 1 18-64 12-42-19" fill="#f0c6a2"/>
 <path d="m233 189-9 32-31-11-4-32z" fill="#3c766c"/>
 <path d="m290 194 22-4 14 12-4 18-25-4" fill="#eec29d"/>
 <path d="m249 206 45-2 2 17-44 9z" fill="#754e3b"/>
 <path d="M176 201Q207 188 238 222L232 284 251 335 213 365 177 344 161 283Z" fill="#4f9180"/>
 <path d="m179 223 26-9 21 24-5 40-41-4z" fill="#f2d7a4"/><path d="m178 277 52 8 1 16-58-7z" fill="#57423c"/>
 <path d="m183 297-36 51 42 21 24-28 20 21 30-23-30-39z" fill="#3b6e68"/>
 <path d="m156 346 22 8-14 22-18 89-36 67-24-11 31-79 16-72zm60 11 27-6 16 92 43 80-24 12-56-76-13-58z" fill="#efc59c"/>
 <path d="m109 493-29 12-16 73-20 15 2 15 56-1 11-45 21-48zm164 18 31-11 20 58 32 28-4 19-61 1-9-32z" fill="#445966"/>
 <path d="m88 523 28 9m166-5 29-8m-264 80 52 0m196 0 51-1" stroke="#d6bc89" stroke-width="4"/>
 <path d="m183 225 51 92" stroke="#7b553e" stroke-width="10"/><path d="m193 242 35 60" stroke="#c0995f" stroke-width="2"/>
 <path d="m198 147 1 34 21 16 10-33" fill="#e9b58e"/>
 <path d="M177 94Q201 63 232 86L249 116 234 146 212 163 193 152 179 129Z" fill="#f5caa7"/>
 <path d="m233 123 28-21-18 29-13 3" fill="#f4c8a0"/>
 <path d="M171 128Q155 105 175 80 194 57 225 69 252 67 265 44 260 79 242 89L252 116 239 138 231 105 211 100 202 124 192 110 180 141Z" fill="#784f46"/>
 <path d="M177 102Q119 108 96 145L41 162 91 173 54 204 119 185 104 215 151 184 184 141" fill="#8b5b4d"/>
 <path d="m163 118-46 43-44 12m92-33-34 36m68-95-13 18m38-16 13 14" stroke="#bc8360" stroke-width="2" fill="none"/>
 <path d="m198 127 11-5m18-2 8 2" stroke="#333d4c" stroke-width="2.3"/><ellipse cx="206" cy="130" rx="3" ry="4.5" fill="#5c947d" stroke="none"/><path d="m221 128 1 10 5 0m-13 10 13-3" stroke="#ac776b" stroke-width="1.2" fill="none"/>
 <path d="M335 94Q294 149 329 208L340 243Q319 308 345 370L353 416" stroke="#353f4a" stroke-width="10" fill="none"/>
 <path d="M335 94Q294 149 329 208L340 243Q319 308 345 370L353 416" stroke="#b89962" stroke-width="5" fill="none"/>
 <path d="m335 97-33 111 51 205" stroke="#ecd7aa" stroke-width="1.5" fill="none"/>
 <path d="m107 213 238-10" stroke="#dcc7a0" stroke-width="3"/><path d="m346 198 18 4-18 7zm-221 16-16-11-13 2 13 10-13 10 15-1z" fill="#b7c5ab"/>
 <path d="m154 274-16 45m-12-58-23 35m174-160 24-10" stroke="#c7d8bc" stroke-width="2" opacity=".6"/>
`,{stroke:'#334853',width:2.1});

const cartoon=frame(`
 <!-- Massive barrel torso, tiny legs, square grin: original western cartoon. -->
 <path d="m145 421-28 102 21 43 57-1 22-105m24-11 5 109 64 11 12-47-36-96" fill="#806047"/>
 <path d="m118 510 71 4 5 28-10 20-66-9zm126 7 73-6 8 37-74 13z" fill="#d2bb8d"/>
 <path d="m125 546-25 39 6 22 91-1 8-31-20-27zm128 7-9 25 12 29 95-1 4-23-43-35z" fill="#4a4540"/>
 <path d="M134 224Q83 239 82 307L111 415 151 458 280 459 319 414 345 299Q335 240 282 227Z" fill="#d89d78"/>
 <path d="M142 256Q172 233 206 256L213 316 176 337 132 318ZM226 257Q258 233 291 259L298 319 257 337 221 316Z" fill="#ebb58b" stroke="none"/>
 <path d="m219 300-5 101m-39-34 36-9 42 9m-74 23 33-6 34 6" fill="none" stroke="#ad7058" stroke-width="4"/>
 <path d="m115 235-39 11-19 41 36 27 53-22 10-42zm171 3 47 6 35 49-30 28-62-21-8-48z" fill="#d5c098"/>
 <path d="m78 271-15 34 30 12 16-24m204-19 35 34-26 16-20-21" fill="#a98e6b" stroke="none"/>
 <path d="m85 304-29 26-10 51 36 30 37-26 9-52m204-29 31 24 18 49-31 30-42-22-5-45" fill="#dc9e76"/>
 <path d="m48 366-8 32 17 30 34 2 17-36m224-16 16 41 32 3 14-27-17-32" fill="#584b3f"/>
 <path d="m45 407 7 30 29 12 23-19-9-25m256 6 4 28 27 9 22-20-11-27" fill="#e2a47b"/>
 <path d="m131 247 145 171-23 16-141-171z" fill="#5d4637"/><path d="m145 276 109 124" stroke="#b68d58" stroke-width="3"/>
 <path d="m115 408 202 1 3 36-206 1z" fill="#5b4539"/><rect x="192" y="404" width="49" height="45" rx="6" fill="#d9b25e"/><rect x="204" y="416" width="25" height="22" rx="3" fill="#68513c"/>
 <path d="m145 166 11 58 52 30 54-21 21-69" fill="#d59870"/>
 <path d="M140 126Q139 61 211 60 291 57 298 128L284 181 263 214 178 214 147 180Z" fill="#dba07a"/>
 <path d="M133 139 119 103 147 106 136 66 175 78 194 39 220 65 260 39 273 76 309 72 299 112 321 126 294 157 281 124 255 118 240 134 211 117 176 132 158 120 151 153Z" fill="#654334"/>
 <path d="m151 174 20-14 24 24 22-10 23 10 26-26 23 17-7 49-30 33-37 14-40-18-27-31z" fill="#754c35"/>
 <path d="m176 185 78 1-10 32-54-1z" fill="#fff0c7"/><path d="m199 190 0 17m26-17v18" stroke="#c5aa7e" stroke-width="2"/>
 <path d="m173 145 24-4m43-1 24 4" stroke="#4a3d34" stroke-width="9"/><circle cx="189" cy="151" r="4" fill="#253e43" stroke="none"/><circle cx="248" cy="151" r="4" fill="#253e43" stroke="none"/>
 <path d="m215 145-9 25 22 0" fill="#bc7b5c" stroke="#a86d51" stroke-width="3"/><path d="m186 234 23 14m21-16 11-9" stroke="#a6754b" stroke-width="3"/>
 <path d="m369 227-15 354" stroke="#493d33" stroke-width="18"/><path d="m369 227-15 354" stroke="#947342" stroke-width="9"/>
 <path d="M367 159Q344 112 318 124L294 174 316 233Q341 239 365 205ZM377 160Q400 113 422 125L436 174 418 230Q391 240 376 206Z" fill="#a7b7b1"/>
 <path d="m318 128-12 47 16 46m95-91 8 45-14 44" fill="none" stroke="#f5e6bf" stroke-width="8"/>
 <rect x="357" y="153" width="28" height="70" rx="7" fill="#67503c"/>
`,{stroke:'#413b35',width:5.8});

const darkKnight=frame(`
 <!-- Narrow angular armor, a huge blade and a torn, moving red cape. -->
 <path d="M167 174Q113 180 106 269L62 385 82 394 41 511 85 495 65 577 153 543 191 575 244 520 339 566 319 495 378 506 324 377 294 222 251 177Z" fill="#8e3545"/>
 <path d="m155 211-24 146-52 183 64-28 43 32 34-53m49-265 19 193 52 120-58-26-32 26-16-97" fill="#542c40" stroke="none"/>
 <path d="m175 375-37 83 18 89-33 38 8 20 63-1 20-43 1-86 13-63m20-2-7 86 36 58 31 18 23-17-30-38-4-76-20-50" fill="#384556"/>
 <path d="m148 465 40 9 14 66-30 22-14-31zm102-1 36-13 5 63-15 15-27-26z" fill="#536779"/>
 <path d="m166 477 9 65 17-9-8-51m78-18 11 46 11-4-2-40" fill="#9ca8aa" stroke="none"/>
 <path d="m158 549 35-3 5 40-12 17-60-1-4-14zm120-38 24 6 21 20-7 16-43-9-18-21" fill="#778896"/>
 <path d="M170 199 219 180 267 201 285 274 263 343 220 369 168 344 147 274Z" fill="#34485c"/>
 <path d="m219 192 3 134 46-19 7-46-22-49z" fill="#627e90" stroke="none"/>
 <path d="m167 225 51 28 52-27-20 36-31 18-35-20z" fill="#a5b3b5"/>
 <path d="m160 298 59 23 55-23-8 27-46 29-49-28z" fill="#283b4b"/><path d="m177 310 39 19m19-3 25-14" stroke="#9cb2b7" stroke-width="2"/>
 <path d="m165 345 112-1 6 26-64 14-63-14z" fill="#583c45"/><path d="m219 344-17 20 18 14 17-17z" fill="#b68d68"/>
 <path d="m167 189-41 4-30 43 35 36 43-21 14-33zm102 1 43 7 31 44-36 34-43-26-10-32z" fill="#587185"/>
 <path d="m121 206-15 29 26 23 29-17-14-27m149-6 30 30-22 24-28-23 10-25" fill="#a7b3b6" stroke="none"/>
 <path d="m118 263-14 63 42 24 20-80m140-6 11 67-44 22-18-82" fill="#334b5f"/>
 <path d="m104 320-7 42 39 23 22-40m154-20 8 38-40 25-20-40" fill="#8a9ca7"/>
 <path d="m100 358 0 33 20 17 21-25m136-22-4 28 19 19 22-18" fill="#495566"/>
 <path d="m184 163 9 34 27 18 26-19 8-35" fill="#7d919e"/>
 <path d="M173 107 188 68 221 55 256 72 269 111 260 162 222 189 182 165Z" fill="#526e82"/>
 <path d="m219 64 2 89 38-19 0-36-27-25z" fill="#8aa2ad" stroke="none"/>
 <path d="m179 114 42 17 44-17-7 24-37 17-40-17z" fill="#142735"/>
 <path d="m187 124 29 12m12 1 28-13" stroke="#e8a16d" stroke-width="3"/>
 <path d="m219 130-4 40 8 10 8-12-4-37" fill="#b8c2ba"/>
 <path d="M199 72Q178 25 220 16 257 24 281 49L255 45 269 69 238 54 244 82Z" fill="#ad4557"/>
 <!-- Greatsword, planted vertically; the pose is not the paladin's. -->
 <path d="m111 223-19 290 17 80 20-79-8-290z" fill="#a7b9b9"/><path d="m111 230-2 340 12-55-5-269z" fill="#dbe0ce" stroke="none"/>
 <path d="m77 380 35-12 34 12-4 11-30-6-31 7z" fill="#b99569"/><path d="m112 390v47" stroke="#523b3c" stroke-width="12"/><path d="m106 398 13 5m-13 8 13 4m-13 8 13 5" stroke="#bc986f" stroke-width="2"/>
 <path d="m126 300-8 13m171-18 8 17m-93 116-9 18" stroke="#b3c5c5" stroke-width="2"/>
`,{stroke:'#162a39',width:2.7});

const storybook=frame(`
 <!-- A hunched, pear-shaped elder; curled shoes and a crooked crescent hat. -->
 <path d="M152 295Q110 343 100 445L83 544 138 572 210 556 285 577 334 544 312 455Q294 335 261 298Z" fill="#737a9f"/>
 <path d="m135 356-21 173 33 22 48-20 16-149m62-19 34 174-28 24-49-26-5-145" fill="#a0a4be" stroke="none"/>
 <path d="m133 550-16 27-34 6-8 18 23 13 59-2 22-25-2-27m71-4 2 34 28 24 67-5 19-20-14-10-27 14-31-37" fill="#7c6563"/>
 <path d="m102 605 50-1m130 1 42-4" stroke="#cbb68d" stroke-width="3"/>
 <path d="m184 306-25 175 35 60 28-53-1-177z" fill="#e1d1b0"/><path d="m197 343-7 147 12 24 9-24-2-146" fill="#c2b99e" stroke="none"/>
 <path d="m137 323-40 18-38 71 27 25 48-34 30-46m104-38 33 17 42 57-18 31-62-40-22-36" fill="#858dad"/>
 <path d="m60 401 32 24 9-24-27-22zm251-16 25 21 15-23-26-20z" fill="#ddccaa"/>
 <path d="m68 397-14-6-17 12 7 23 22-5 13-10m246-26 5-21 17-1 9 19-13 21" fill="#deb69b"/>
 <path d="m136 401 139 1 7 26-147 4z" fill="#8d7160"/><path d="m205 398-14 17 16 18 18-17z" fill="#d8b876"/>
 <path d="M170 215Q144 236 156 283 178 320 230 321L270 290 278 249 246 215Z" fill="#e0b59a"/>
 <path d="M155 239Q137 270 166 311L173 350 200 373 219 405 236 374 250 351 262 314Q285 300 279 267L254 280 240 261 216 282 189 263 176 284Z" fill="#f1e7ce"/>
 <path d="M164 292q22 40 42 43m45-36-22 51m-41-30 18 44m27-44-11 52" fill="none" stroke="#c9c5b2" stroke-width="2"/>
 <path d="M178 214Q195 173 235 190 266 195 271 223L273 248 246 267 198 257Z" fill="#e6bea2"/>
 <path d="M241 225Q275 220 288 237 282 249 258 249" fill="#e9c4a8"/>
 <path d="m186 226 18-7m28-1 14 5" stroke="#eae0c6" stroke-width="7"/><path d="m190 234 13-2m28 0 12 2" stroke="#5f6265" stroke-width="2"/>
 <path d="M133 205Q149 179 164 162L176 109Q167 67 136 73L106 89 116 56Q151 29 182 63L227 116 246 170 285 190 304 213Q214 244 133 223Z" fill="#7d85ac"/>
 <path d="m167 163 12-50q-7-44-36-49 25-7 43 28l38 70z" fill="#a4abc2" stroke="none"/>
 <path d="m164 169 82 0 10 21-103 7z" fill="#c8af78"/><path d="m209 167-10 16 12 12 12-14z" fill="#bbd6c1"/>
 <path d="M136 214Q221 232 297 209" fill="none" stroke="#c1b59b" stroke-width="3"/>
 <path d="M343 587 337 279Q333 230 355 200 379 175 366 149 354 128 336 139 318 152 330 171" fill="none" stroke="#a18d6e" stroke-width="10"/>
 <path d="m339 272 15-39m-16 6-16-30m19-22 17-16" stroke="#7a986d" stroke-width="4"/><path d="m352 235 21-12-5 21-17 5zm-28-29-14-16-3 21 17 10z" fill="#93ad7b"/>
 <path d="m326 150 15-15 14 17-9 25-17-9z" fill="#b6d8c6" stroke="#dee9c9"/>
 <path d="m33 382 39-15 30 16 39-4-6 39-36 12-33-20-36 7z" fill="#8c7667"/><path d="m37 375 37-14 27 16 37-5-6 37-33 12-30-20-35 9z" fill="#eee0bd"/>
 <path d="m99 379-1 35m-52-31 23-8 20 12m-42 6 20-6 18 10m21-13 17-5m-18 14 18-5" stroke="#b3a58b" stroke-width="1.5" fill="none"/>
 <g fill="#e5d49b" stroke="none"><path d="m92 325 4 10 11 3-10 5-5 10-3-11-10-4 10-3z"/><path d="m129 297 3 8 8 2-8 4-3 8-3-9-8-3 9-2z"/><circle cx="64" cy="347" r="3"/><circle cx="119" cy="341" r="2"/></g>
 <path d="m131 475 9 15-11 14-8-14zm154 10 8 16-12 12-6-16z" fill="#d4c08d" stroke="none"/>
`,{stroke:'#6b6d75',width:2.1});

const paperArcher=frame(`
 <!-- Graphic side profile in a leaping pose: each shape is a paper plane. -->
 <path d="m188 199-80 71-66 20 65-6-25 50 70-47 11 61 51-74z" fill="#a59072"/>
 <path d="m185 186-80 73-36 43 67-28 14 47 34-33 35-64z" fill="#5c8577"/>
 <path d="m187 202-53 80 24 22 31-58 31-24z" fill="#3e665e"/>
 <path d="m200 326 18 69 78 37 43 65 23-13-27-78-69-55-22-43z" fill="#c99476"/>
 <path d="m198 328-25 63-59 68 15 24 82-63 29-70z" fill="#d7aa89"/>
 <path d="m114 445-27 63-45 29 13 16 60-17 25-58z" fill="#47575d"/>
 <path d="m92 502 29-28-7 49-54 17 30-23z" fill="#6e7471"/>
 <path d="m325 468 18 52 44 37 11-15-27-45-18-41z" fill="#4d5d60"/>
 <path d="m345 498 24 16 17 30-35-28z" fill="#7b8078"/>
 <path d="m179 204 41-12 45 47-9 50 14 46-50 45-44-43 12-57-22-33z" fill="#8fa087"/>
 <path d="m220 201 30 41-6 47 15 45-37 29 6-64-27-52z" fill="#bdba98"/>
 <path d="m179 278 76 10 7 17-81-10z" fill="#6e5b49"/><path d="m216 288 16 1-2 14-16-1z" fill="#dbc695"/>
 <path d="m197 219-33 7-59-25-10 17 61 43 47-7z" fill="#9da88c"/>
 <path d="m108 202-19-14-35 4 7 17 35 12z" fill="#d6ab89"/>
 <path d="m230 219 35-18 60 23-9 23-55-10-30 14z" fill="#d7ad8b"/>
 <path d="m237 214 29-11 13 31-36 17z" fill="#a5b194"/>
 <path d="m287 211 30 9-2 26-30-5z" fill="#66594b"/>
 <path d="m315 224 18-8 16 9-1 17-30 5z" fill="#e2bd97"/>
 <path d="m200 156 5 50 26 14 13-37-10-25z" fill="#ca987b"/>
 <path d="m183 114 37-25 34 25 6 29 20 16-26 9-18 24-34-13-18-30z" fill="#dfb792"/>
 <path d="m178 107 33-37 36 28 11 24-38-9-21 32-5 36-26-15z" fill="#577d70"/>
 <path d="m215 86 26 20-28-3-25 39-4 24-8-20 11-40z" fill="#93a38b"/>
 <path d="m200 127-8 44-41 48 33-10-25 43 45-29 20-54-10-34z" fill="#4f4c44"/>
 <path d="m242 141 12-3-5 9z" fill="#343f43"/><path d="m247 168 13-5-4 7z" fill="#a27b65"/>
 <path d="M353 107 327 155 341 224 355 262 338 328 370 394 375 426 391 399 359 327 374 263 358 219 343 160 368 113Z" fill="#b49365"/>
 <path d="m356 115-15 44 17 64 16 40-17 66 29 67-17-66 15-67-17-43-17-61 16-43z" fill="#dfc492"/>
 <path d="m357 112-30 115 49 192" fill="none" stroke="#e7dab8" stroke-width="1.5"/>
 <path d="m89 195 274 40-1 4-274-40z" fill="#d5bd8d"/><path d="m363 228 24 12-26 5z" fill="#c0c8ac"/>
 <path d="m100 191-22-19-18 1 25 22-25 13 20 6 24-18z" fill="#748d7b"/>
`,{stroke:'none',width:0});

const inkSorceress=frame(`
 <!-- An elongated sorceress in flowing calligraphic curves, not the staff mage. -->
 <path d="M190 174Q120 139 123 78 73 124 106 208 58 203 58 251 72 231 92 240 47 293 81 331 88 303 112 300 84 363 111 390 131 330 172 300L243 272Q313 276 311 343 354 301 311 248 364 236 344 177 330 211 305 204 329 146 281 96 300 162 249 177Z" fill="#263e43"/>
 <path d="M188 181Q153 200 159 244L173 310 157 389 103 547 135 573 183 561 220 593 252 561 302 578 343 547 285 412 264 320 271 239 244 184Z" fill="#f1ead5"/>
 <path d="M190 201Q175 258 201 308 175 354 187 393L141 546 182 535 214 565Q198 460 231 401 259 355 228 308L248 221Z" fill="#273e43"/>
 <path d="m168 355-19 126-37 63 23 15 24-15m116-177 20 94 39 83-32 16-36-70-15-85" fill="#6d7a70" stroke="none"/>
 <path d="m173 214-39 23-39 75 34 28 47-69m75-55 33 16 44 43-13 33-57-33-24-28" fill="#eee7d2"/>
 <path d="M128 250Q75 273 62 323L44 389 100 366 142 313" fill="#f4ecd7"/>
 <path d="m64 323-14 53 47-18 36-47-33 28-17 4 6-43" fill="#263e43" stroke="none"/>
 <path d="m300 271 24-13 23 11 10 20-9 7-14-13-15 9" fill="#eee7d2"/>
 <path d="m169 304 90 1 4 19-49 13-47-16z" fill="#273e43"/><path d="m213 301-11 18 13 12 14-15z" fill="#eee7d2"/>
 <path d="m188 164 6 34 23 21 23-25 4-34" fill="#eae1c9"/>
 <path d="M181 116Q188 80 224 85 254 89 255 119L248 152 222 177 198 164 184 143Z" fill="#f6eed9"/>
 <path d="M175 136Q155 108 181 78 216 54 247 77 278 95 260 139L244 113 227 101 209 125 205 104 187 141 188 169Z" fill="#273e43"/>
 <path d="m191 137 14 3m26-2 12-5" fill="none" stroke="#273e43" stroke-width="2"/><path d="m217 138-4 13 7 1m-13 10 17-2" fill="none" stroke="#849080" stroke-width="1.3"/>
 <path d="M186 77Q190 39 212 30 207 48 223 62 240 47 238 30 263 46 255 81L224 93Z" fill="#f1e9d0"/>
 <path d="m222 65-8 15 9 11 12-13z" fill="#273e43"/>
 <path d="M143 143Q124 180 144 224M112 211Q95 257 120 281M280 136Q293 175 277 201M299 220Q324 250 310 280" fill="none" stroke="#b8c0aa" stroke-width="1.5"/>
 <path d="M99 578Q204 629 329 580M117 585Q219 613 310 584" fill="none" stroke="#617469" stroke-width="1.5"/>
 <ellipse cx="343" cy="221" rx="42" ry="43" fill="none" stroke="#455e57" stroke-width="1.5"/>
 <path d="M360 185Q326 197 332 230 337 251 359 258 318 255 307 225 304 197 334 183Z" fill="#425c54" stroke="none"/>
 <path d="m342 208 3 10 11 2-10 5-4 11-3-11-11-4 11-3z" fill="#f1ead5" stroke="#435e55" stroke-width="1"/>
 <path d="M98 581 108 282Q111 253 93 230 78 218 90 200 104 184 117 202 127 222 108 232" fill="none" stroke="#2c4547" stroke-width="7"/>
 <path d="m181 413-12 43m83-51 19 63m-48 3-9 55m-20-42-6 26m94-14 11 27" fill="none" stroke="#66796c" stroke-width="1.3"/>
`,{stroke:'#344a49',width:1.8});

export const drawings=[
 {id:'chibi',name:'Chibi',member:'paladin',tag:'CABEÇÃO + CORPO PEQUENO',paper:'#e9d6b8',ink:'#5c594e',svg:chibi,description:'Paladino de duas cabeças e meia de altura, olhos enormes, escudo grande e armadura arredondada.'},
 {id:'anime',name:'Anime de aventura',member:'archer',tag:'POSE DE AÇÃO',paper:'#dce4d1',ink:'#365c57',svg:anime,description:'Arqueira esguia puxando a flecha, cabelos ao vento e proporções longas de animação japonesa.'},
 {id:'cartoon',name:'Cartoon ocidental',member:'barbarian',tag:'EXAGERO + EXPRESSÃO',paper:'#ead2a5',ink:'#65432f',svg:cartoon,description:'Bárbaro de peito enorme, pernas curtas, sorriso quadrado e um machado duplo desproporcional.'},
 {id:'dark',name:'HQ de fantasia sombria',member:'knight',tag:'ÂNGULOS DRAMÁTICOS',paper:'#a9b0a8',ink:'#263d4d',svg:darkKnight,description:'Cavaleiro alto de armadura pontuda, elmo fechado, espada longa e capa vermelha rasgada em movimento.'},
 {id:'storybook',name:'Livro de contos',member:'mage',tag:'CURVAS + ASSIMETRIA',paper:'#eee0c7',ink:'#72768a',svg:storybook,description:'Mago idoso curvado, barriga de pera, barba branca, sapatos enrolados e chapéu torto como uma lua.'},
 {id:'paper',name:'Recorte gráfico',member:'archer',tag:'PERFIL + DIAGONAIS',paper:'#ddd0b7',ink:'#4e7067',svg:paperArcher,description:'Arqueira de perfil saltando, construída com recortes angulares, planos de papel e silhueta em diagonal.'},
 {id:'ink',name:'Fantasia em nanquim',member:'mage',tag:'GESTO + LINHA FLUIDA',paper:'#e8dec3',ink:'#344c46',svg:inkSorceress,description:'Feiticeira alongada de coroa lunar, cabelo ondulante e mangas fluidas, desenhada em curvas de tinta.'}
];

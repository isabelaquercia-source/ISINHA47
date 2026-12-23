// Original vector illustrations. No external art, fonts, textures or image APIs.
const definitions=`<defs>
 <linearGradient id="steel" x1="0" x2="1" y1="0" y2=".8"><stop stop-color="#e6f2ed"/><stop offset=".32" stop-color="#a4c8c5"/><stop offset=".56" stop-color="#eff5e7"/><stop offset=".7" stop-color="#729b9d"/><stop offset="1" stop-color="#416b78"/></linearGradient>
 <linearGradient id="gold" x1="0" x2="1" y1="0" y2=".9"><stop stop-color="#ffe4a0"/><stop offset=".4" stop-color="#d9ac58"/><stop offset=".66" stop-color="#fff2b9"/><stop offset="1" stop-color="#9a6b35"/></linearGradient>
 <linearGradient id="teal" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#5b9b8a"/><stop offset=".45" stop-color="#296657"/><stop offset="1" stop-color="#102f37"/></linearGradient>
 <linearGradient id="cloth" x1="0" x2=".9" y1="0" y2="1"><stop stop-color="#f7ebce"/><stop offset=".5" stop-color="#dadac5"/><stop offset="1" stop-color="#829d98"/></linearGradient>
 <linearGradient id="skin" x1="0" x2=".7" y1="0" y2="1"><stop stop-color="#ffe6bd"/><stop offset=".65" stop-color="#efbd94"/><stop offset="1" stop-color="#bd7e68"/></linearGradient>
 <linearGradient id="leather" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#bc8852"/><stop offset=".5" stop-color="#795136"/><stop offset="1" stop-color="#382e2c"/></linearGradient>
 <linearGradient id="green" x1="0" x2=".8" y1="0" y2="1"><stop stop-color="#83aa75"/><stop offset=".5" stop-color="#3a7256"/><stop offset="1" stop-color="#1b433d"/></linearGradient>
 <linearGradient id="violet" x1="0" x2=".75" y1="0" y2="1"><stop stop-color="#9d91d8"/><stop offset=".45" stop-color="#5d5798"/><stop offset="1" stop-color="#2c315d"/></linearGradient>
 <linearGradient id="blue" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#a6f7e9"/><stop offset=".4" stop-color="#63c5d8"/><stop offset="1" stop-color="#5e6dbf"/></linearGradient>
 <linearGradient id="hair" x1="0" x2=".9" y1="0" y2="1"><stop stop-color="#fff1bd"/><stop offset=".55" stop-color="#d8ae6b"/><stop offset="1" stop-color="#9b714d"/></linearGradient>
 <radialGradient id="aura"><stop stop-color="#8fffe7" stop-opacity=".7"/><stop offset=".4" stop-color="#7bdbe7" stop-opacity=".24"/><stop offset="1" stop-color="#7bdbe7" stop-opacity="0"/></radialGradient>
 <radialGradient id="bless"><stop stop-color="#ffe7a0" stop-opacity=".65"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
</defs>`;
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" width="880" height="1280" viewBox="0 0 440 640">${definitions}<g stroke="#263c43" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;

const paladin=svg(`
 <!-- Great mantle and banner, behind the armor. -->
 <circle cx="221" cy="194" r="137" fill="url(#bless)" stroke="none"/>
 <path d="M167 171 Q124 188 115 274 L88 540 Q128 560 158 538 L196 571 260 536 319 546 Q304 473 317 367 L284 181Z" fill="url(#cloth)"/>
 <path d="m159 200-23 213-28 122 30-7 31-139m117-181 9 244 17 80-26-9-23-157" fill="#799e96" stroke="none" opacity=".48"/>
 <path d="m118 518 17-84m4 101 19-127m130 114-17-114" fill="none" stroke="#f0e3b5" stroke-width="3"/>
 <!-- Legs and articulated greaves. -->
 <path d="m174 396-22 101 16 91 35 3 12-96 12-86m15-5-9 98 15 85 34-4 9-93-22-98" fill="#354d56"/>
 <path d="m161 464 42 6 4 25-18 15-31-15zm74 6 43-8 5 31-30 17-18-14z" fill="url(#gold)"/>
 <path d="m159 500 31 13 11 70-17 17-21-12zm92 13 31-15-3 84-25 15-12-15z" fill="url(#steel)"/>
 <path d="m173 512 9 67m83-66-7 62" fill="none" stroke="#e5f3eb" stroke-width="3"/>
 <path d="m163 578 34 1 7 24-8 9-57-1-4-10zm81 0 33-3 23 26-3 11-52 1-9-13z" fill="url(#steel)"/>
 <path d="m139 607 61 1m43 1 54-2" stroke="#bd9a57" stroke-width="5"/>
 <!-- Teal tabard and ornate plate cuirass. -->
 <path d="m165 300-27 136 39 31 41-27 33 27 39-38-25-130z" fill="url(#teal)"/>
 <path d="m160 327-11 100 28 25 32-28 39 28 29-25-19-100" fill="none" stroke="#e2be73" stroke-width="4"/>
 <path d="m218 343-11 35-21 13 22 14 10 25 11-26 21-13-23-14z" fill="url(#gold)" stroke="#d4b46d"/>
 <path d="M166 184 Q219 164 273 187 L281 266 265 317 Q219 335 163 313 L147 259Z" fill="url(#steel)"/>
 <path d="m163 212 54 43 55-43m-55 43v61m-51-49 50 14 49-14" fill="none" stroke="#567e83" stroke-width="3"/>
 <path d="m170 197 48 40 46-41-44 12z" fill="#eaf2e5" stroke="none"/>
 <path d="m218 222-8 18-17 7 18 8 7 22 9-22 17-8-18-7z" fill="url(#gold)"/>
 <path d="m161 304 107 1 3 19-109 2z" fill="url(#leather)"/><rect x="205" y="302" width="29" height="26" rx="4" fill="url(#gold)"/><path d="m219 308-6 8 6 7 7-7z" fill="#3a897f"/>
 <!-- Layered shoulder armor, arms and hands. -->
 <path d="m166 180-36 4-25 32 23 30 39-8 15-22z" fill="url(#gold)"/><path d="m133 190-17 23 17 20 33-13-6-22z" fill="url(#steel)"/>
 <path d="m272 181 35 9 22 29-24 29-39-10-11-23z" fill="url(#gold)"/><path d="m303 198 15 19-17 19-30-15 8-24z" fill="url(#steel)"/>
 <path d="m121 234-14 53-16 36 24 17 27-48 7-49m149-8 17 52-2 58-30 6-10-58-4-41" fill="url(#steel)"/>
 <path d="m102 291 27 13-12 30-31-12zm188-3 29-2 4 30-32 7z" fill="url(#gold)"/>
 <path d="m88 316-7 25 7 19 17-3 13-24m175-14-3 25 14 16 14-5 3-27" fill="url(#leather)"/>
 <!-- Sword: the long edge and sun-shaped guard stay readable at thumbnail size. -->
 <path d="m89 154-12 139 12 22 12-22z" fill="url(#steel)"/><path d="m89 167-1 130" stroke="#fff6ca" stroke-width="2"/>
 <path d="m58 304 30-8 31 8-4 10-26-5-26 5z" fill="url(#gold)"/><path d="m87 314v44" stroke="#6a4d36" stroke-width="10"/><path d="m81 324 14 4m-14 8 14 4m-14 7 14 4" stroke="#c5a069" stroke-width="2"/><path d="m88 356-8 12 8 10 9-10z" fill="url(#gold)"/>
 <!-- Heraldic kite shield. -->
 <path d="M294 286 354 310 349 386 Q331 427 297 450 263 426 248 385L245 311Z" fill="url(#gold)"/>
 <path d="m295 299 46 21-5 63q-12 30-39 52-27-22-37-53l-4-61z" fill="url(#teal)"/>
 <path d="m296 314v105m-30-74 60 1" stroke="#d5c38c" stroke-width="4"/>
 <path d="m296 333-8 23-19 13 20 12 8 26 8-26 19-13-20-12z" fill="url(#gold)"/>
 <circle cx="297" cy="369" r="7" fill="#f8f0cb"/>
 <!-- Neck, face and swept hair. -->
 <path d="m197 150 1 31 22 15 24-18-3-30" fill="url(#skin)"/>
 <path d="m190 159-12 21 39 29 40-27-13-23-24 27z" fill="url(#gold)"/>
 <path d="M181 110 Q175 67 217 62 258 59 260 110 L253 143 234 163 211 168 190 151Z" fill="url(#skin)"/>
 <path d="M179 125 Q164 91 181 69 199 46 230 52 270 57 266 96L253 122 247 88 227 73Q220 100 192 109L190 141Z" fill="url(#hair)"/>
 <path d="m187 93 28-26m-7 34 25-30m-7 20 16-16" fill="none" stroke="#fff0b6" stroke-width="3"/>
 <path d="m197 122 11-2m25 1 11 2" stroke="#354d53" stroke-width="3"/><ellipse cx="205" cy="126" rx="3" ry="4" fill="#5c9483" stroke="none"/><ellipse cx="237" cy="127" rx="3" ry="4" fill="#5c9483" stroke="none"/><path d="m219 128-3 12 6 1m-12 10 16 0" fill="none" stroke="#ac7762" stroke-width="1.6"/>
 <path d="m182 116-5-7-4 6 5 17 8 2m71-14 7-6 2 7-6 15-6 1" fill="url(#skin)"/>
 <path d="m182 83 6-12 30 4 30-3 10 12-18 6-22-8-22 8z" fill="url(#gold)"/><path d="m219 70-7 11 7 10 7-10z" fill="#6fc8b0"/>
 <path d="m157 248-9 14m137-15 10 13m-130 11-9 14" stroke="#e8f1da" stroke-width="2" opacity=".65"/>
`);

const archer=svg(`
 <!-- Arrow shafts, feathered quiver and flowing forest cloak. -->
 <path d="m252 205 29-137m-15 144 38-128m-24 140 43-126" stroke="#d8c29a" stroke-width="3"/>
 <path d="m279 77-13-18 13 2 8-15 6 17-12 27m21 5-9-22 13 7 12-12 1 20-16 19m17 4-4-23 12 10 15-9-4 19-22 15" fill="#d9d9b0"/>
 <path d="m250 182 51 12-21 135-49-12z" fill="url(#leather)"/><path d="m247 195 52 12m-64 96 49 11" stroke="#c6a16e" stroke-width="5"/>
 <path d="M155 185 Q100 232 98 344 L68 537 136 523 178 555 236 521 299 540 282 402 277 210 229 177Z" fill="url(#green)"/>
 <path d="m140 234-16 170-34 115 34-13 37-153m91-129 8 161 29 136-24-5-29-137" fill="#183f3b" stroke="none" opacity=".6"/>
 <path d="m87 527 51-16 38 29 60-29 50 16" stroke="#b4bd79" stroke-width="4" fill="none"/>
 <!-- Trousers, tall leather boots and bent stance. -->
 <path d="m167 369-23 94-12 72 35 7 38-87 12-68m9-3 12 87 35 65 33-15-21-83-22-60" fill="#b7ba97"/>
 <path d="m153 471 32 11-16 52 6 62-24 15-39-4-2-13 17-20 6-61z" fill="url(#leather)"/>
 <path d="m245 479 33-13 15 47 2 49 25 31-2 14-42 1-22-19 4-57z" fill="url(#leather)"/>
 <path d="m138 504 30 7m-32 8 31 8m95-12 29-9m-26 25 29-9" stroke="#c29a65" stroke-width="5"/>
 <path d="m133 546 19 0-1 35m123-33 5 33m-160 21 39 2m123 0 35-1" stroke="#d5b17b" stroke-width="2" fill="none"/>
 <!-- Layered tunic, split hem, strapped leather chest. -->
 <path d="M163 199 Q200 177 248 199 L263 305 277 393 245 422 208 393 170 420 136 392 155 303Z" fill="url(#green)"/>
 <path d="m167 301-18 82 24 24 34-29 40 28 16-19-16-86" fill="none" stroke="#b5bf81" stroke-width="4"/>
 <path d="m162 205 77-2 15 80-31 24-67-17-9-49z" fill="url(#leather)"/>
 <path d="m160 221 69 14 14 44-22 16-54-17z" fill="#a77748" stroke="none"/>
 <path d="m170 201 75 101-14 12-77-102z" fill="#d1b181"/><path d="m178 218 46 60" stroke="#6a563c" stroke-width="1.5" stroke-dasharray="3 6"/>
 <path d="m151 299 104 3 3 21-110-3z" fill="#533c30"/><rect x="194" y="298" width="25" height="25" rx="3" fill="url(#gold)"/><rect x="200" y="304" width="13" height="13" rx="1" fill="#675537"/>
 <path d="m232 321 29 1 7 43-18 9-20-9z" fill="url(#leather)"/><path d="m236 330 24 1-11 14z" fill="#bc955c"/>
 <!-- Bow arm and leather vambraces. -->
 <path d="m148 210-29 22-23 50 20 17 35-44 20-25m74-24 31 20 39 53-17 17-50-41-20-19" fill="url(#green)"/>
 <path d="m112 268-19 21-17 35 18 13 29-34 7-17m161-21 29 22 17 40-24 11-27-39" fill="url(#skin)"/>
 <path d="m91 294 20 16-18 28-26-12zm215 0 25-8 15 34-27 11z" fill="url(#leather)"/><path d="m87 307 18 13m211-14 22-8" stroke="#d4b47b" stroke-width="3"/>
 <path d="m71 325-10 19 7 18 16-3 9-23m228-13 7 22 15 6 13-12-11-19" fill="url(#skin)"/>
 <!-- Long recurve bow and taut string. -->
 <path d="M348 166 Q316 201 342 260 L350 338 Q331 408 351 461 369 495 350 518" fill="none" stroke="#382e2a" stroke-width="13"/>
 <path d="M348 166 Q316 201 342 260 L350 338 Q331 408 351 461 369 495 350 518" fill="none" stroke="#d5a568" stroke-width="7"/>
 <path d="m348 169 23 169-21 176" fill="none" stroke="#f5deb3" stroke-width="1.6"/><path d="m348 319 5 42" stroke="#5b4840" stroke-width="12"/><path d="m345 328 13 3m-13 7 13 3m-12 7 12 3" stroke="#e0bc83" stroke-width="2"/>
 <!-- Hood, hair, face and pointed elven ears. -->
 <path d="M162 172 Q136 141 148 99 167 56 208 55 252 50 271 97L273 167 243 193 176 195Z" fill="url(#green)"/>
 <path d="M161 142 Q158 83 211 75 256 79 258 142L243 177 184 181Z" fill="#2b4139"/>
 <path d="m186 151-1 39 27 17 24-19-2-40" fill="url(#skin)"/>
 <path d="M178 107 Q210 77 244 109 L242 150 223 170 206 173 183 154Z" fill="url(#skin)"/>
 <path d="m179 126-24-11 18 29 13 4m57-19 24-15-16 30-10 5" fill="url(#skin)"/>
 <path d="M173 137 Q155 115 181 91 198 72 225 85 256 89 253 124L240 140 237 108 221 103 211 126 201 111 184 137 182 165Z" fill="#664b36"/>
 <path d="m200 91-15 28m43-22 17 15" stroke="#aa7e4d" stroke-width="3" fill="none"/>
 <path d="m191 137 12-3m23 0 12 2" stroke="#29423e" stroke-width="3"/><ellipse cx="199" cy="140" rx="3" ry="4" fill="#8cad65" stroke="none"/><ellipse cx="231" cy="140" rx="3" ry="4" fill="#8cad65" stroke="none"/><path d="m214 143-3 10 5 1m-11 8 15-1" stroke="#ae806a" stroke-width="1.5" fill="none"/>
 <path d="m166 169 44 28 45-29-6 26-37 22-40-20z" fill="url(#green)"/><path d="m211 193-9 13 10 12 11-12z" fill="url(#gold)"/><path d="m208 206 8-9-3 13" stroke="#568c68"/>
 <path d="m148 219 15 16m82-18-8 17m-65 101-10 36m78-35 9 36" stroke="#b7c48b" stroke-width="2" opacity=".7"/>
`);

const mage=svg(`
 <!-- Enchanted mist and curling ribbons behind the robe. -->
 <circle cx="328" cy="194" r="96" fill="url(#aura)" stroke="none"/>
 <circle cx="112" cy="335" r="81" fill="url(#aura)" stroke="none"/>
 <path d="M181 192 Q137 206 133 293L93 542 142 561 174 542 220 564 269 546 315 558 298 432 280 230 245 190Z" fill="url(#violet)"/>
 <path d="m157 271-12 149-30 116 23-5 32-123m91-146 8 166 24 107-22-7-25-139" fill="#272f5b" stroke="none"/>
 <!-- Boots and layered long tunic. -->
 <path d="m174 508-9 74-23 18 3 14 53-3 14-27 3-71m25 1 1 72 14 27 49-1 4-14-26-19-5-71" fill="#303951"/>
 <path d="m150 604 44 0m65 3 41-2" stroke="#c7b78d" stroke-width="3"/>
 <path d="m183 212-13 130-31 194 40 17 35-20 38 20 37-15-35-198-9-128z" fill="url(#cloth)"/>
 <path d="m183 316-19 214 20 10 28-18 38 18 21-9-30-211" fill="#b3bec0" stroke="none" opacity=".6"/>
 <path d="m202 346-8 173m30-173 13 173" stroke="#f3ebd0" stroke-width="5" fill="none"/>
 <!-- Split royal-blue overcoat, moon edging, gold fastenings. -->
 <path d="m177 188-24 40-10 95-34 216 34 14 45-84 19-135-7-132zm65 10-11 135 21 134 38 89 27-17-33-210-6-102z" fill="url(#violet)"/>
 <path d="m183 202 10 129-19 126-41 83m107-337-5 128 25 128 41 85" stroke="#d9c89c" stroke-width="5" fill="none"/>
 <path d="m145 486 18 8-10 20-17 6zm129 7 18-8 11 34-18-6z" fill="url(#gold)"/>
 <path d="m164 293 95 3 3 23-101-2z" fill="#51415d"/><path d="m213 287-17 21 19 19 19-19z" fill="url(#gold)"/><path d="m214 297-8 11 9 9 8-9z" fill="#74cbca"/>
 <!-- Broad sleeves: one holding a spell, the other a staff. -->
 <path d="m160 215-27 14-26 61-35 49 49 42 41-54 24-85m69-29 29 13 25 51 31 33-28 42-47-34-30-70" fill="url(#violet)"/>
 <path d="m76 330 44 38 13-20-43-37zm224-26 36 23 12-22-34-26z" fill="url(#gold)"/>
 <path d="m83 329 33 27 6-11-34-29zm225-25 24 16 8-13-27-17z" fill="url(#cloth)"/>
 <path d="m81 326-14-1-11 13 5 13 10-2 3-9 14 1 11 10 8-4m217-43 2-15 14-6 13 10-2 20-13 9z" fill="url(#skin)"/>
 <!-- Ancient curved staff topped by a luminous crystal. -->
 <path d="M341 584 334 244Q337 206 360 179L357 143 340 126 318 134 309 157 325 182" fill="none" stroke="#293c48" stroke-width="14"/>
 <path d="M341 584 334 244Q337 206 360 179L357 143 340 126 318 134 309 157 325 182" fill="none" stroke="#ad9767" stroke-width="9"/>
 <path d="m336 418 9 5m-10-15 9 5m-10-15 10 4m-10-15 10 4" stroke="#e4d2a1" stroke-width="3"/>
 <path d="m337 132-22 30 23 37 20-36z" fill="url(#blue)" stroke="#bafcec" stroke-width="2"/><path d="m337 134-2 59-17-31z" fill="#d1fff2" stroke="none" opacity=".8"/>
 <ellipse cx="336" cy="174" rx="42" ry="16" transform="rotate(-18 336 174)" fill="none" stroke="#a9f7e1" stroke-width="1.5" opacity=".8"/>
 <!-- Floating open spellbook and a circle of runes. -->
 <path d="m45 302 36-9 24 14 33-3-4 31-33 7-27-16-32 4z" fill="#4a416b"/><path d="m49 296 32-8 24 15 30-4-4 28-29 8-24-15-32 4z" fill="url(#cloth)"/>
 <path d="m103 304-2 27m-45-29 22-5 16 9m-39 4 18-4 18 9m19-7 16-3m-16 10 15-3" stroke="#7c8491" stroke-width="1.6" fill="none"/>
 <ellipse cx="90" cy="287" rx="50" ry="17" fill="none" stroke="#8cdfd6" stroke-width="2"/><path d="m58 275 4 7m14-13 2 8m18-8-1 8m18-3-3 7m19 1-5 5" stroke="#b8ffee" stroke-width="2"/>
 <!-- Neck, silver hair, face and long pointed wizard hat. -->
 <path d="m194 165-1 28 21 16 25-15-5-32" fill="url(#skin)"/>
 <path d="m189 189-22 18 44 35 46-34-22-20-19 18z" fill="url(#cloth)"/>
 <path d="m176 132 7 35 24 19 21-3 21-20 5-36-31-23z" fill="url(#skin)"/>
 <path d="M174 132 Q165 155 177 189L195 170 190 146 205 155 216 131 230 148 240 138 241 176 260 190Q269 152 253 125Z" fill="#dbe3e1"/>
 <path d="m184 143-4 29m69-29 3 29m-56-41 3 10" stroke="#a2b9c2" stroke-width="2" fill="none"/>
 <path d="m198 154 11-2m19 1 10 1" stroke="#405363" stroke-width="2.5"/><ellipse cx="205" cy="158" rx="2.8" ry="3.6" fill="#6a87b6" stroke="none"/><ellipse cx="231" cy="158" rx="2.8" ry="3.6" fill="#6a87b6" stroke="none"/><path d="m219 158-3 11 5 1m-11 7 15-1" stroke="#b58775" stroke-width="1.5" fill="none"/>
 <path d="M146 124 Q159 102 174 105 L187 57 218 22 250 54 261 100 292 114 305 137Q246 165 177 148L140 139Z" fill="url(#violet)"/>
 <path d="m185 69 33-37 22 28 15 48-66-3z" fill="#837eb8" stroke="none"/>
 <path d="m172 106 87-7 4 18-95 9z" fill="url(#gold)"/><path d="m220 100-10 13 12 12 12-14z" fill="url(#blue)"/>
 <path d="M146 129Q220 147 297 126" stroke="#c9b992" stroke-width="3" fill="none"/>
 <path d="m207 60-5 13 8 5 7-8-10-2m27 14 4 10m-56 343 6 12-11 7-5-12zm80 0 9 11-9 9-8-12z" stroke="#dfd4a3" stroke-width="1.6" fill="none"/>
 <g fill="#bbf8e3" stroke="none"><path d="m374 204 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/><path d="m290 94 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="65" cy="258" r="3"/><circle cx="130" cy="268" r="2"/><circle cx="360" cy="232" r="2.5"/></g>
`);

export const characters=[
 {id:'paladin',name:'Paladino',title:'Guardião da aurora',role:'Aço, luz e proteção',color:'#e2c68b',svg:paladin,description:'Armadura prateada, tabardo verde, espada e escudo heráldico. Um guardião de silhueta firme e manto claro.'},
 {id:'archer',name:'Arqueira',title:'Sentinela do bosque',role:'Couro, folhas e precisão',color:'#a9ce95',svg:archer,description:'Capuz de floresta, armadura de couro, aljava e arco recurvo. Uma silhueta leve, de exploradora élfica.'},
 {id:'mage',name:'Mago',title:'Estudioso das marés',role:'Tinta, cristais e mistério',color:'#b7abef',svg:mage,description:'Manto violeta, chapéu pontudo, livro de feitiços e cajado de cristal. A magia aparece em traços de luz turquesa.'}
];
export function medievalPrompt(member='party',pixel=false){
 const subject=member==='party'?'grupo de aventureiros com paladino, arqueira e mago':characters.find(c=>c.id===member)?.name.toLowerCase()||'grupo de aventureiros';
 return `${subject[0].toUpperCase()+subject.slice(1)} em ${pixel?'pixel art':'ilustração 2D de alta resolução, sem pixel art'}, fantasia medieval, personagens desenhados em um diorama 3D de ruínas e floresta, luz suave, profundidade e atmosfera de RPG ${pixel?'HD-2D':'2.5D ilustrado'}.`;
}
export const studyCharacters={combo:'paladin',cel:'paladin',rim:'archer',flat:'barbarian',outline:'knight',hatching:'mage',halftone:'archer',painted:'barbarian',sumie:'mage',hd2d:'archer',illustrated:'paladin',pbr:'knight',lab:'mage'};
export const heroNames={paladin:'Paladino',archer:'Arqueira',mage:'Mago',barbarian:'Bárbaro',knight:'Cavaleiro'};
export const heroPalettes={paladin:['#3a887a','#e8e8cd','#334c59'],archer:['#4c895c','#dab780','#483d32'],mage:['#8473b6','#e3dcc2','#33375b'],barbarian:['#986247','#c8b38b','#493a31'],knight:['#54748c','#c5d3d7','#344456']};

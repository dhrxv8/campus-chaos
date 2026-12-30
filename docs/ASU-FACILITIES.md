# Tempe campus facilities

This register covers the 240 entries in the game's [ASU UniversityFacilities](https://gis.m.asu.edu/server/rest/services/FDM/UniversityFacilities/MapServer/0) point export.
236 have dedicated building or landmark geometry. A single complex may cover several entries.
The remaining four are a walkable bridge, an open dome, a garage ramp and the underground tunnel network. The tunnels have a map pin only.

The register checks each marker for obstructions and compares the campus coordinate to the footprint or a documented offset. The walking test follows the gold line from spawn and Old Main lawn to each marker using the game’s movement and collision rules.
The model register flags 52 entries as approximate. Other entries can also have inferred details.
These checks establish coverage. They cannot verify individual windows, hidden walls or changes since the aerial survey.
See [exterior checks](CAMPUS-CHECK.md) and [model references](BUILDINGS.md) for evidence and limitations.

## Survey notes

- The base uses the June 2025 USDA NAIP aerial and Maricopa 2020–21 USGS 3DEP points. Building heights use metres relative to a datum of 355 m. Newer buildings use the newer plan, photographs and published descriptions.
- The [district utility plant](https://cfo.asu.edu/tempe-district-utility-plant) has a distinct footprint from the Mill Avenue residence hall. The [Helmick Center](https://tours.asu.edu/tempe/paul-helmick-center) was formerly College Avenue Commons.
- [University Gateway](https://tours.asu.edu/tempe/gateway) and the [Mill Avenue garage](https://www.dfdg.com/our-work/project/asu-mill-avenue-parking-garage) have separate approaches from Mill Avenue and 10th Street. The [residence hall](https://tours.asu.edu/tempe/new-residence-hall) is across the garage from Gateway.
- [Vista del Sol](https://housing.asu.edu/housing-communities/residential-colleges/vista-del-sol) has several wings. Window groupings on B, C, F and H are inferred from the available views and measured heights.
- All four [outdoor classrooms](https://news.asu.edu/20201103-sun-devil-life-asu-herberger-institute-outdoor-trumpet-opera-classes-covid) use the measured white roof bays. Furniture locations are inferred. [Skyspace](https://cfo.asu.edu/skyspace) has a clear central aperture.
- [Brickyard parking](https://venus.sod.asu.edu/roboticscamp/directions.html) follows the surveyed drop on Myrtle Avenue. Parking levels and building interiors are outside this exterior model.
- Run `node tools/campus-check.js` to reproduce the pin checks and rebuild both registers. Run `node tools/walk-campus.js` to verify the routes. Append building keys to check more origins. Run `node tools/check-roofs.js SURVEY_DIR` to compare the model roofs with the survey. Separate solar meshes, open roofs, construction and trees can affect the roof differences.

| Game key | Destination | Model | Footprint ID | Coverage |
| --- | --- | --- | --- | --- |
| 176 | Grounds Maintenance Facility | Gymnastics, wrestling and service sheds | 942159626 | Approximate |
| 183 | Recreation And Sports Fields Restroom | Recreation field facilities | 900000045 | Approximate |
| 184 | Recreation Storage Building | Recreation field facilities | 900000044 | Approximate |
| 190 | Tempe District Utility Plant | Tempe District Utility Plant | 900000060 | Approximate |
| 054A | Interdisciplinary Science And Technology Bldg Ii Support | ISTB II Support | 30407161 | Approximate |
| 128H | South Storage | Hobbs House and South Storage | 900000048 | Approximate |
| 185A | Locker Annex | Packard Stadium and batting tunnels | 900000047 | Approximate |
| 186A | Brix Apartments A | Brix Apartments | 958942920 | Approximate |
| 186B | Brix Apartments B | Brix Apartments | 958942921 | Approximate |
| ACACI | Hav- Acacia Hall (E Wing) | Acacia Hall | 30407994 | Residence complex |
| ACHAL | Hav- Acourtia Hall (H Wing) | Hassayampa Academic Village | 12347002 | Residence complex |
| ADEAB | Adelphi Commons (Wings A/B) | Adelphi Commons (Wings A/B) | 257007823 | Residence complex |
| ADECD | Adelphi Commons (Wings C/D) | Adelphi Commons (Wings C/D) | 257007828 | Residence complex |
| ADEEFG | Adelphi Commons (Wings E/F/G) | Adelphi Commons (Wings E/F/G) | 257007826 | Residence complex |
| ADEHJK | Adelphi Commons (Wings H/J/K) | Adelphi Commons (Wings H/J/K) | 257007821 | Residence complex |
| ADELM | Adelphi Commons (Wings L/M) | Adelphi Commons (Wings L/M) | 257007822 | Residence complex |
| ADEN | Adelphi Commons (Wing N) | Adelphi Commons (Wing N) | 257007824 | Residence complex |
| ADEPQR | Adelphi Ii Commons (Wings P/Q/R) | Adelphi Ii Commons (Wings P/Q/R) | 257007831 | Residence complex |
| ADESTU | Adelphi Ii Commons (Wings S/T/U) | Adelphi Ii Commons (Wings S/T/U) | 257007829 | Residence complex |
| ADEV | Adelphi Ii Commons Community Center (Wing V) | Adelphi Ii Commons Community Center (Wing V) | 257007832 | Residence complex |
| AGVHAL | Barrett College Agave Hall | Agave Hall | 256986544 | Residence complex |
| ALBER | Farrington Softball Stadium | Farrington Softball Stadium | 30421182 | Custom exterior |
| ANX | The Annex | The Annex | 30420645 | Custom exterior |
| APMA | Asu Performing & Media Arts | Performing & Media Arts | 30421445 | Custom exterior |
| AQUAT | Mona Plummer Aquatic Complex | Mona Plummer Aquatic Center | 30420661 | Custom exterior |
| ARHAL | Hav- Arroyo Hall (B Wing) | Arroyo Hall | 30408001 | Residence complex |
| ARM | Armstrong Hall | Armstrong Hall | 28878404 | Custom exterior |
| ART | Art Bldg. | Art Building | 28822379 | Custom exterior |
| ARWH | Art Warehouse | Art Warehouse | 28822381 | Custom exterior |
| ASUPD | Asu Police | ASU Police Department | 909767574 | Custom exterior |
| BA | W. P. Carey School of Business / Business Administration | Business Administration | 28821988 | Custom exterior |
| BAC | Business Administration C Wing | Business Administration C Wing | 28821973 | Custom exterior |
| BBTS | Band Bldg., Toilets & Storage | Band storage and restrooms | 30421132 | Approximate |
| BDA | Biodesign Institute Bldg A | Biodesign A and B | 30407331 | Custom exterior |
| BDB | Biodesign Institute Bldg B | Biodesign A and B | 30407279 | Custom exterior |
| BDC | Biodesign Institute Bldg C | Biodesign C | 561567562 | Custom exterior |
| BDH | Bulldog Hall | Bulldog Hall | 28878299 | Custom exterior |
| BKSTR | Bookstore | Campus Store | 28878276 | Custom exterior |
| BRO | Bro Softball Hitting Facility | Farrington Softball Stadium | 900000043 | Custom exterior |
| BTPS | Batting Tunnels @ Packard Stadium | Packard Stadium and batting tunnels | 30420784 | Approximate |
| BYAC | Artisan Court At The Brickyard | Artisan Court at the Brickyard | 230588068 | Approximate |
| BYENG | Brickyard Engineering | Brickyard on Mill | 157628480 | Custom exterior |
| BYOH | Orchidhouse At The Brickyard | Orchidhouse | 157628508 | Approximate |
| CAM | College Avenue Market Place | College Avenue Market Place | 30407363 | Approximate |
| CDN | Design North | College of Design | 28822451 | Custom exterior |
| CDS | Design South | College of Design | 28822457 | Custom exterior |
| CERHAL | Barrett College Cereus Hall | Cereus Hall | 256986546 | Residence complex |
| CFS | Center For Family Studies | Center for Family Studies | 28822952 | Custom exterior |
| CHAPL | Danforth Chapel | Danforth Chapel | 28822660 | Custom exterior |
| CHPF | Combined Heat And Power Facility | Combined Heat and Power | 591451205 | Custom exterior |
| CHUPA | Hav- Chuparosa Hall (D Wing) | Chuparosa Hall | 30407982 | Residence complex |
| COOR | Coor Hall | Coor Hall | 12350155 | Custom exterior |
| COWDN | Cowden Family Resources Bldg. | Cowden Family Resources | 30406539 | Custom exterior |
| CP | Central Plant | Central Plant | 29215860 | Custom exterior |
| CPS | Central Plant South | Central Plant South | 30408166 | Custom exterior |
| CRTVC | Creativity Commons | Creativity Commons | 28878239 | Custom exterior |
| CSAC | Carson Student Athlete Center | Stadium south building | 1156816190 | Custom exterior |
| CTRPT | Centerpoint Bldg. A | Centerpoint offices | 543997788 | Custom exterior |
| CWHAL | Barrett College Cottonwood Hall | Cottonwood Hall | 256986547 | Residence complex |
| DFA | Desert Financial Arena | Desert Financial Arena | 28753079 | Landmark |
| DH | Durham Hall | Durham Hall | 28930749 | Custom exterior |
| DISCVRY | Discovery Hall | Discovery Hall | 28822011 | Custom exterior |
| ECANX | Engineering Center Annex | Engineering Annex | 29216442 | Approximate |
| ECB | Engineering Center B | Engineering Center A to F | 29216480 | Approximate |
| ECC | Engineering Center C | Engineering Center A to F | 29216547 | Approximate |
| ECD | Engineering Center D | Engineering Center A to F | 29216548 | Approximate |
| ECE | Engineering Center E | Engineering Center A to F | 29216549 | Approximate |
| ECF | Engineering Center F | Engineering Center A to F | 29216555 | Approximate |
| ECG | Engineering Center G | Engineering Center G | 29216259 | Custom exterior |
| ED | Farmer Education Bldg. | Farmer Education Building | 56412 | Custom exterior |
| EDB | Payne Hall | Payne Hall | 28822195 | Custom exterior |
| EDC | Education Lecture Hall | Education Lecture Hall | 28822160 | Custom exterior |
| ENGRC | Engineering Research Center | Engineering Research Center | 29216331 | Custom exterior |
| FAC | ASU Art Museum / Nelson Fine Arts Center | Nelson Fine Arts Center | 12350154 | Custom exterior |
| FMMEY | Fm Materials And Equipment Yard | FM Materials and Equipment Yard | 30421300 | Approximate |
| FULTN | Fulton Center | Fulton Center | 18100432 | Custom exterior |
| GHALL | Dixie Gammage Hall | Dixie Gammage Hall | 28822719 | Custom exterior |
| GLVA | Greek Village · Building A | Greek Leadership Village A | 942207801 | Residence complex |
| GLVB | Greek Village · Building B | Greek Leadership Village B | 942159630 | Residence complex |
| GLVC | Greek Village · Building C | Greek Leadership Village - BLDG C | 942159631 | Residence complex |
| GLVCC | Greek Village Community Center | Greek Leadership Village Community Center | 909817872 | Residence complex |
| GLVD | Greek Village · Building D | Greek Leadership Village D | 942159632 | Residence complex |
| GWC | Goldwater Center For Science & Engineering | Goldwater Center | 30407135 | Custom exterior |
| HAYDN | Hayden Hall | Hayden Hall | 900000010 | Custom exterior |
| HBH | Harrington-Birchett House | Harrington-Birchett House and West Garage | 544817170 | Approximate |
| HHE | Hayden Hall East | Hayden Hall | 900000009 | Custom exterior |
| HHW | Hayden Hall West | Hayden Hall | 900000008 | Custom exterior |
| HLMK | Paul C. Helmick Center | Paul C. Helmick Center | 544817159 | Custom exterior |
| HOBBS | Hobbs House | Hobbs House and South Storage | 1249661962 | Approximate |
| HONHAL | Barrett, The Honors College / Honors Hall | Honors Hall | 4799951 | Residence complex |
| HSB | Health Service | Student Health Services | 30406705 | Custom exterior |
| INTDSA | Interdisciplinary A | Interdisciplinary A | 28822089 | Custom exterior |
| INTDSA144 | Interdisciplinary A Outdoor Room | Outdoor classrooms | 900000056 | Approximate |
| INTDSB | Interdisciplinary B | Interdisciplinary B | 28822061 | Custom exterior |
| IRISH | Irish Hall A (Academic Offices) | Irish Hall | 900000007 | Custom exterior |
| IRISH152 | Irish Hall B (Northwest) | Irish Hall | 900000005 | Custom exterior |
| IRISH153 | Irish Hall C (Southwest) | Irish Hall | 900000006 | Custom exterior |
| ISTB1 | Interdisciplinary Science And Technology Building I | ISTB 1 | 28866562 | Custom exterior |
| ISTB2 | Interdisciplinary Science And Technology Building Ii | ISTB 2 | 28866736 | Custom exterior |
| ISTB4 | Interdisciplinary Science And Technology Building 4 | ISTB 4 | 221569489 | Custom exterior |
| ISTB5 | Interdisciplinary Science And Technology Building V | ISTB 5 | 30407117 | Custom exterior |
| ISTBX | Wrigley Hall / ISTB 10 | ISTB 10 | 30406522 | Custom exterior |
| JNHAL | Barrett College Juniper Hall | Juniper Hall | 338921486 | Residence complex |
| JOBA | Hav- Jojoba Hall (C Wing) | Jojoba Hall | 30407997 | Residence complex |
| L20 | Desert Arboretum Park | Desert Arboretum Park | 30420868 | Custom exterior |
| LSA | Life Sciences Center A | Life Sciences | 60505 | Custom exterior |
| LSB | Life Sciences Center B-Animal Care | Life Sciences | 1498101157 | Custom exterior |
| LSC | Life Sciences Center C | Life Sciences | 29215993 | Custom exterior |
| LSD | Life Sciences Center D-Aquatic Terrestrial | Life Sciences | 1498101158 | Custom exterior |
| LSE | Life Sciences Tower E-Wing | Life Sciences | 29215974 | Custom exterior |
| LYC | Lyceum Theatre | Lyceum Theatre | 28822944 | Custom exterior |
| MA | Mullett Arena | Mullett Arena | 1125289643 | Custom exterior |
| MANZH | Manzanita Hall | Manzanita Hall | 256984986 | Residence complex |
| MANZY | Manzy Cafe | Manzy Cafe | 30420488 | Custom exterior |
| MASH | Mill Avenue Student Housing | Mill Avenue residence hall | 1327767001 | Approximate |
| MB | Best Hall A | Best Hall | 900000001 | Custom exterior |
| MB53 | Best Hall B | Best Hall | 900000002 | Custom exterior |
| MB54 | Best Hall C | Best Hall | 900000003 | Custom exterior |
| MCENT | Matthews Center | Matthews Center | 28822889 | Custom exterior |
| MCL | Mcclintock Hall | McClintock Hall | 56414 | Custom exterior |
| MCRD | Mccord Hall | McCord Hall | 339043001 | Custom exterior |
| MHALL | Matthews Hall | Matthews Hall | 28822867 | Custom exterior |
| MOEUR | Moeur Bldg. | Moeur Building | 28822110 | Custom exterior |
| MRBLA | Asu At Mirabella | Mirabella | 1123219936 | Custom exterior |
| MSB | Material Services Bldg. | Gymnastics, wrestling and service sheds | 942159628 | Approximate |
| MSHAL | Hav- Mesquite Hall (F Wing) | Hassayampa Academic Village | 12347002 | Residence complex |
| MSHAL127 | Hav- Mesquite Outdoor Room | Outdoor classrooms | 900000057 | Approximate |
| MUSIC | Music Bldg. | Music Building | 28822215 | Custom exterior |
| MVHAL | Hav- Mohave Hall (A Wing) | Mohave Hall | 30408013 | Residence complex |
| NCP | Northern Chiller Plant | Northern Chiller Plant | 945073158 | Custom exterior |
| NEEB | Neeb Hall | Neeb Hall | 28822368 | Custom exterior |
| NVS1 | 777 Tower At Novus | 777 Tower at Novus | 910307714 | Approximate |
| PABLO | San Pablo Residence Hall | San Pablo Residence Hall | 71887 | Residence complex |
| PABLO224 | San Pablo Residence Hall (Classroom) | San Pablo Hall | 30420472 | Approximate |
| PBS | Packard Baseball Stadium | Packard Stadium and batting tunnels | 900000040 | Approximate |
| PS1 | Apache Blvd. Parking Structure (Apache & College) | Apache garage | 65015456 | Approximate |
| PS2 | Tyler Street Parking Structure (Mcallister & Tyler) | Campus garages | 29736099 | Custom exterior |
| PS3 | Myrtle Avenue Parking Structure | Campus garages | 28822327 | Custom exterior |
| PS4 | Rural Road Parking Structure (Rural Road) | Rural Road and Stadium garages | 28878477 | Custom exterior |
| PS5 | Stadium Parking Structure (Veterans Way) | Rural Road and Stadium garages | 28769223 | Custom exterior |
| PS6 | University Towers Parking Structure (Towers) | Campus garages | 30420080 | Custom exterior |
| PS7 | Packard Drive Parking Structure | Campus garages | 28740179 | Custom exterior |
| PS8 | Novus Parking Structure | Novus Place garage | 909831582 | Custom exterior |
| PS9 | Mill Avenue Parking Structure | Campus garages | 1327767000 | Custom exterior |
| PSB | Bateman Physical Sciences Center B | Bateman Physical Sciences | 30407045 | Custom exterior |
| PSC | Bateman Physical Sciences Center C | Bateman Physical Sciences | 30407023 | Custom exterior |
| PSC208 | Physical Sciences C Outdoor Room | Outdoor classrooms | 900000059 | Approximate |
| PSD | Bateman Physical Sciences Center D | Bateman Physical Sciences | 30407018 | Custom exterior |
| PSE | Bateman Physical Sciences Center E | Bateman Physical Sciences | 30406865 | Custom exterior |
| PSF | Bateman Physical Sciences Center F | Bateman Physical Sciences | 30406767 | Custom exterior |
| PSG | Bateman Chemical Storage Building (G) | Bateman Physical Sciences | 30406793 | Custom exterior |
| PSH | Bateman Physical Sciences Center H | Bateman Physical Sciences | 30406805 | Custom exterior |
| PSHED | Packard Stadium Shed (Nw) | Packard Stadium and batting tunnels | 900000046 | Approximate |
| PSY | Psychology Bldg. | Psychology | 29216715 | Custom exterior |
| PSYN | Psychology North | Psychology North | 28866724 | Custom exterior |
| PVE | Palo Verde East (F) | Palo Verde East | 3444657 | Residence complex |
| PVW | Palo Verde West (G) | Palo Verde West | 3444658 | Residence complex |
| PWH | Piper Writers House | Piper Writers House | 30406737 | Custom exterior |
| RBHL | Ross-Blakley Hall | Ross-Blakley Hall | 28878390 | Custom exterior |
| RFPF | Robson Family Player Facility | Whiteman Tennis Center | 30420690 | Custom exterior |
| RP01 | Fulton Center Parking Structure | Campus garages | 30407351 | Custom exterior |
| RP02 | Brickyard Parking Garage | Brickyard parking ramp | — | Entrance only |
| RSS1 | Research Support Services 1 | Research Support Services 1 | 1078715156 | Approximate |
| RWHAL | Barrett College Rosewood Hall | Rosewood Hall | 338921487 | Residence complex |
| SAF | Student Athlete Facility | Student Athlete Facility | 900000042 | Approximate |
| SCD | Sonora Center | Sonora Center | 30408176 | Custom exterior |
| SCOB | Schwada Classroom Office Bldg. | Schwada | 28866501 | Custom exterior |
| SCOB227 | Schwada Outdoor Room | Outdoor classrooms | 900000058 | Approximate |
| SDH | Sun Devil Hall | Sun Devil Hall | 28878211 | Custom exterior |
| SDSP | Sun Devil Sports Performance | Gymnastics, wrestling and service sheds | 30420981 | Approximate |
| SGHAL | Barrett College Sage Hall | Sage Hall | 256986545 | Residence complex |
| SHESC | School Of Human Evolution And Social Change | School of Human Evolution and Social Change | 29216912 | Custom exterior |
| SLSTDM | Soccer & Lacrosse Stadium | Soccer grandstand | 30421156 | Approximate |
| SONX | Sonora Annex | Sonora Center | 958965010 | Custom exterior |
| SS | Social Sciences Bldg. | Social Sciences | 56415 | Custom exterior |
| SSV | Student Services Bldg. | Student Services | 28822055 | Custom exterior |
| STADIP | Stadium Ice Production | Stadium Ice Production | 900000049 | Approximate |
| STADNL | Stadium North Lockerroom | Gymnastics, wrestling and service sheds | 30420830 | Approximate |
| STADS | Stadium Suites | Mountain America Stadium | 15635252 | Landmark |
| STAUF | Stauffer Communication Arts A | Stauffer Communication Arts | 28822362 | Custom exterior |
| STAUF245 | Stauffer Communication Arts B | Stauffer Communication Arts | 28822362 | Custom exterior |
| STPV | Student Pavilion | Student Pavilion | 554566584 | Custom exterior |
| THERM | Thermal Energy Storage | Thermal Energy Storage | 900000052 | Approximate |
| TKRHA | Tooker House A | Tooker House A | 590166117 | Residence complex |
| TKRHC | Tooker House C | Tooker House C | 590166119 | Residence complex |
| TKRHD | Tooker House Dining | Tooker House Dining | 1123251436 | Residence complex |
| TRACK | Sun Angel Stadium | Sun Angel Stadium | 900000041 | Approximate |
| TYLER | Tyler Mall Cantina | Tyler Mall Cantina | 574632563 | Custom exterior |
| UCLUB | University Club | University Club | 30406689 | Custom exterior |
| UGB | University Gateway Building | University Gateway | 1123220741 | Approximate |
| UNCTRA | University Center Bldg. A | University Center A | 30421459 | Custom exterior |
| UNCTRB | University Center Bldg. B | University Center | 30421471 | Custom exterior |
| UNCTRC | University Center Bldg. C | University Center | 257009013 | Custom exterior |
| UNIVT | University Towers | University Towers | 65384746 | Custom exterior |
| USB | University Services | University Services | 30408132 | Custom exterior |
| USE | Urban Systems Engineering | Urban Systems Engineering | 30407183 | Custom exterior |
| UTN | University Tunnel Network | University tunnels | — | Below grade, map pin only |
| VBHAL | Hav- Verbena Hall (G Wing) | Hassayampa Academic Village | 12347002 | Residence complex |
| VDDM | Verde Dickey Dome | Verde Dickey Dome | 30421119 | Custom exterior |
| VDSB | Vista Del Sol B | Vista del Sol B | 256992834 | Residence complex |
| VDSC | Vista Del Sol C | Vista del Sol C | 256992836 | Residence complex |
| VDSCB | Vista Del Sol Cabana/Pump House | Vista del Sol pool pavilion and cabana | 1489558615 | Approximate |
| VDSCC | Vista Del Sol Community Center (A) | Vista del Sol Community Center | 256986557 | Residence complex |
| VDSD | Vista Del Sol D | Vista del Sol D | 256992835 | Residence complex |
| VDSDM | Vista Del Sol Dome | Vista del Sol gold dome | — | Open shelter |
| VDSE | Vista Del Sol E | Vista del Sol E | 256992832 | Residence complex |
| VDSF | Vista Del Sol F | Vista del Sol F | 256986555 | Residence complex |
| VDSG | Vista Del Sol G | Vista del Sol G | 256986551 | Residence complex |
| VDSGAZ | Vista Del Sol Pavilion | Vista del Sol pool pavilion and cabana | 900000054 | Approximate |
| VDSH | Vista Del Sol H | Vista del Sol H | 256986552 | Residence complex |
| VDSI | Vista Del Sol I | Vista del Sol I | 256986549 | Residence complex |
| VDSJ | Vista Del Sol J - West Tower | Vista del Sol J | 256986550 | Residence complex |
| VDSK | Vista Del Sol K - East Tower | Vista del Sol K | 256986553 | Residence complex |
| VDSPS | Vista Del Sol Parking Structure | Vista del Sol garage | 256992837 | Custom exterior |
| VDSTC | Vista Del Sol Trash Compaction | Vista del Sol Trash Compaction | 900000051 | Approximate |
| VVDS | Villas @ Vista Del Sol | Villas @ Vista Del Sol | 712701946 | Residence complex |
| WCPH | Walton Center For Planetary Health | Walton Center | 1123501296 | Custom exterior |
| WG | West Garage | Harrington-Birchett House and West Garage | 945102489 | Approximate |
| WGTF | Womens Gymnastics Training Facility | Gymnastics, wrestling and service sheds | 30421241 | Approximate |
| WHALL | West Hall | West Hall | 28822716 | Custom exterior |
| WILOHAL | Barrett College Willow Hall | Willow Hall | 338921488 | Residence complex |
| WLSN | Wilson Hall | Wilson Hall | 1484828002 | Custom exterior |
| WTC | Whiteman Tennis Center | Whiteman Tennis Center | 30420695 | Custom exterior |
| WTF | Wrestling Training Facility | Gymnastics, wrestling and service sheds | 30421249 | Approximate |
| WUC | Weatherup Center | Weatherup Center | 257009022 | Custom exterior |
| WXLR | Wexler Hall | Wexler Hall | 30407086 | Custom exterior |
| X39 | Grounds Department Agricultural Chemical Storage | Agricultural Chemical Storage | 900000050 | Approximate |
| X62 | Skyspace Ramada | Skyspace Ramada | 900000053 | Custom exterior |
| X96 | University Drive Pedestrian Bridge | University Drive bridge | — | Walkable deck |
| ZWO | Zero Waste Office | Zero Waste Office | 942159627 | Approximate |
| dorm | Tooker House B | Tooker House B | 590166118 | Residence complex |
| eng | Engineering Center A | Engineering Center A to F | 29216420 | Approximate |
| gammage | ASU Gammage | ASU Gammage | 30407398 | Landmark |
| gym | Sun Devil Fitness Complex | Sun Devil Fitness Complex | 30407778 | Custom exterior |
| hall | Murdock Lecture Hall | Murdock Lecture Hall | 554566585 | Custom exterior |
| hayden | Hayden Library | Hayden Library | 28822655 | Custom exterior |
| lab | Noble Science Library | Noble Library | 157628503 | Custom exterior |
| main | Old Main | Old Main | 30406665 | Custom exterior |
| mu | Memorial Union | Memorial Union | 28822637 | Custom exterior |
| stadium | Mountain America Stadium | Mountain America Stadium | 15635252 | Landmark |

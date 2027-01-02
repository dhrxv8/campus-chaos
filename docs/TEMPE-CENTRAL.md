# Tempe central exterior review

This review covers Engineering Center A–F, four outdoor classroom groups and the Vista del Sol cabana and pavilion. The [ASU facilities directory](ASU-FACILITIES.md) identifies the sites. The game keeps these exteriors approximate where individual faces or openings lack corroboration.

## Evidence and measurements

I compared the outlines in `test-results/ultra/aerial/KEY.jpg` with the roof forms and consulted the stored model views in `test-results/ultra/final/KEY.jpg`. The model views are historical captures and may precede the latest changes. The aerial crops show the roof outlines in yellow and the mapped approach in blue. The [52-site review](TEMPE-52.md) records comparisons against the registered [USGS 3DEP survey](https://portal.opentopography.org/usgsDataset?dsid=AZ_MaricopaPinal_1_2020). The [NAIP imagery](https://naip-usdaonline.hub.arcgis.com/) is the aerial reference. These local captures and grids are ignored working files and may not be present in a fresh checkout.

The table reports stored median roof returns in metres above the campus datum and the percentage of compared cells differing by more than 1 m in that snapshot. The snapshot is a reference, and the focused test below checks the current mesh at selected points. Vegetation, nearby buildings, equipment and the different survey and image dates can affect the comparison.

| Site | Stored roof return | Cells over 1 m | Current model and remaining uncertainty |
| --- | ---: | ---: | --- |
| eng · Engineering A | 12.27 | 1.9% | The tall main body and lower east strip are separate. The south court and Palm Walk cover are visible in the aerial. Window divisions, canopy supports and the entrance detail remain approximate. |
| ECB · Engineering B | 6.39 | 10.3% | Long low roof and rooftop equipment follow the survey massing. The east end and individual wall openings are not confirmed. |
| ECC · Engineering C | 6.88 | 11.6% | The raised roof and lower Palm Walk cover are modeled separately. The approach lies beside the wing on Palm Walk. Exact cover supports and door positions are not confirmed. |
| ECD · Engineering D | 6.31 | 16.6% | Long roof with distinct equipment groups and an east-side approach. The east end and equipment details remain approximate. |
| ECE · Engineering E | 5.78 | 14.9% | Low roof and open Palm Walk cover, with the approach on the walk. The cover details and exact openings are not confirmed. |
| ECF · Engineering F | 7.75 | 24.0% | A lower roof surrounds a raised central area and eastern equipment. The aerial shows dark equipment rows. The eastern wall and precise roof transitions remain unconfirmed. |
| INTDSA144 · Interdisciplinary A outdoor room | 4.33 | 0.0% | Three adjacent bays in an L shape. Furniture and fittings are illustrative. |
| MSHAL127 · Hav- Mesquite outdoor room | 5.23 | 0.0% | Four bays with gaps between the outer and middle groups. Individual furniture placement is unconfirmed. |
| SCOB227 · Schwada outdoor room | 5.71 | 1.0% | Three bays in an L shape. Exact fittings and seating are unconfirmed. |
| PSC208 · Physical Sciences C outdoor room | 5.26 | 2.8% | Four bays along the building, with breaks between the groups. Exact fittings and seating are unconfirmed. |
| VDSCB · Vista del Sol cabana | 5.74 | 2.1% | Enclosed south structure with a low pale roof. The pump-house opening and wall finishes remain approximate. |
| VDSGAZ · Vista del Sol pavilion | 5.79 | 1.4% | Open north roof on four piers. The exact pier and beam details are not confirmed. |

The [ASU Engineering Center tour](https://tours.asu.edu/tempe/engineering-center) and [ASU building data](https://lib.asu.edu/sites/g/files/litvpz3326/files/docs/BuildingData.pdf#page=14) provide context for the wings. The outdoor rooms use the [ASU outdoor learning report](https://news.asu.edu/20201103-sun-devil-life-asu-herberger-institute-outdoor-trumpet-opera-classes-covid) and [State Press coverage](https://www.statepress.com/article/2021/01/spcommunity-professors-students-begin-to-take-advantage-of-new-outdoor-learning-structures). [Landscape Forms](https://www.landscapeforms.com/ideas/creating-the-outdoor-spaces-we-need-right-now) provides design context. [ASU student services](https://eoss.asu.edu/student-services/facilities/vista-del-sol-tempe) and [Barrett](https://barretthonors.asu.edu/tempe) identify the Vista del Sol setting.

## Focused checks

Run `node --test tests/central-exteriors.test.js` from the project root. The checks cover finite mesh attributes, selected roof levels and steps, the mapped approaches, the outdoor shade bays and gaps, and collision at posts and the enclosed cabana. The pavilion remains traversable between its supports. Approach checks establish clearance at the mapped locations and short paths. They do not establish exact door locations or routes from campus spawn.

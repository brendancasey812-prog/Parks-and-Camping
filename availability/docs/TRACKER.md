# Internal data tracker

Built 12/22/2026 by `availability/tools/build_tracker.cjs` from the same data as the site. This is a worklist for the daily data run, not shown on the site. Fix an item only from an official source, then rebuild this file.

| Section | Campgrounds |
|---|---|
| Map location doesn't match the row | 2 |
| Alerts that have ended | 0 |
| Live booking calendar not read | 1 |
| Booking rule not verified or not known | 17 |
| Booking rule or release time assumed | 104 |
| Notes that still need confirming | 5 |
| Season not published | 121 |
| Campsite count missing or sources disagree | 146 |
| Nearest town missing or generic | 82 |

## Work these first (25)
Wrong locations, ended alerts and unread calendars, then assumed rules at campgrounds with a release in the next 60 days.

| Campground | Park | Issue |
|---|---|---|
| Deer Group Camp (`rg-231968`) | John Wayne National Forest | Row says 34.221, -116.918; map location 34.33268, -117.83927 |
| Big Reservoir (`rg-10300375`) | Tahoe National Forest | Row says 31.144, -120.756; map location 39.14363, -120.75535 |
| Lake (`rg-233734`) | Angeles National Forest | Calendar read failed |
| Azalea (`seki-azalea`) | Sequoia & Kings Canyon National Parks | Summer is reservation-only; release rule not verified. |
| White Wolf Lodge (`yose-white-wolf-lodge`) | Yosemite National Park | Booking rule not known |
| Wawona Hotel (`yose-wawona-hotel`) | Yosemite National Park | Booking rule not known |
| Glacier Point Ski Hut (winter) (`yose-glacier-point-ski-hut`) | Yosemite National Park | Booking rule not known |
| Merced Lake High Sierra Camp (`yose-hsc-merced-lake`) | Yosemite National Park | Booking rule not known |
| Vogelsang High Sierra Camp (`yose-hsc-vogelsang`) | Yosemite National Park | Booking rule not known |
| South Fork (`nps-sequoia-kings-canyon-national-parks-south-fork`) | Sequoia & Kings Canyon National Parks | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Crags (`nps-lassen-volcanic-national-park-crags`) | Lassen Volcanic National Park | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Devils Postpile Campground (`nps-devils-postpile-national-monument-devils-postpile-campground`) | Devils Postpile National Monument | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Juniper Lake (`nps-lassen-volcanic-national-park-butte-juniper-lake`) | Lassen Volcanic National Park | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Oak Bottom Tent (`nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-oak-bottom-tent`) | Whiskeytown National Recreation Area | Booking rule not known |
| Oak Bottom RV (`nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-oak-bottom-rv`) | Whiskeytown National Recreation Area | Booking rule not known |
| Group Campsites (`sp-colusa-sacramento-river-state-recreation-area-group-campsites`) | Colusa-Sacramento River State Recreation Area | Booking rule not known |
| Castaic Lake (`sp-castaic-lake-state-recreation-area-castaic-lake`) | Castaic Lake State Recreation Area | Booking rule not known |
| Placerita Canyon Group Camp (`sp-placerita-canyon-state-park-placerita-canyon-group-camp`) | Placerita Canyon State Park | Booking rule not known |
| Mendocino Woodlands group camps (`sp-mendocino-woodlands-state-park-mendocino-woodlands-group-camps`) | Mendocino Woodlands State Park | Booking rule not known |
| Del Valle (`sp-lake-del-valle-state-recreation-area-del-valle`) | Lake Del Valle State Recreation Area | Booking rule not known |
| Medicine Lake Recreation Area (`rg-255303`) | Modoc National Forest | 6 months ahead, new day opens daily at 7:00 AM PT · next release 01/01/2027 |
| Patterson Guard Station (`rg-10229798`) | Modoc National Forest | 6 months ahead, new day opens daily at 7:00 AM PT · next release 01/01/2027 |
| Bear Basin Lookout and Cabin (`rg-234262`) | Six Rivers National Forest | 6 months ahead, new day opens daily at 7:00 AM PT · next release 01/01/2027 |
| Wrights Lake Equestrian (`rg-251578`) | Eldorado National Forest | 6 months ahead, new day opens daily at 7:00 AM PT · next release 01/05/2027 |
| Santa Rosa Island Backcountry Beach Camping (`rg-261700`) | Channel Islands National Park | 6 months ahead, new day opens daily at 7:00 AM PT · next release 02/01/2027 |

## Map location doesn't match the row (2)

| Campground | Park | Detail |
|---|---|---|
| Deer Group Camp (`rg-231968`) | John Wayne National Forest | Row says 34.221, -116.918; map location 34.33268, -117.83927 |
| Big Reservoir (`rg-10300375`) | Tahoe National Forest | Row says 31.144, -120.756; map location 39.14363, -120.75535 |

## Alerts that have ended (0)

None.

## Live booking calendar not read (1)

| Campground | Park | Detail |
|---|---|---|
| Lake (`rg-233734`) | Angeles National Forest | Calendar read failed |

## Booking rule not verified or not known (17)

| Campground | Park | Detail |
|---|---|---|
| Castaic Lake (`sp-castaic-lake-state-recreation-area-castaic-lake`) | Castaic Lake State Recreation Area | Booking rule not known |
| Group Campsites (`sp-colusa-sacramento-river-state-recreation-area-group-campsites`) | Colusa-Sacramento River State Recreation Area | Booking rule not known |
| Devils Postpile Campground (`nps-devils-postpile-national-monument-devils-postpile-campground`) | Devils Postpile National Monument | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Del Valle (`sp-lake-del-valle-state-recreation-area-del-valle`) | Lake Del Valle State Recreation Area | Booking rule not known |
| Crags (`nps-lassen-volcanic-national-park-crags`) | Lassen Volcanic National Park | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Juniper Lake (`nps-lassen-volcanic-national-park-butte-juniper-lake`) | Lassen Volcanic National Park | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Mendocino Woodlands group camps (`sp-mendocino-woodlands-state-park-mendocino-woodlands-group-camps`) | Mendocino Woodlands State Park | Booking rule not known |
| Placerita Canyon Group Camp (`sp-placerita-canyon-state-park-placerita-canyon-group-camp`) | Placerita Canyon State Park | Booking rule not known |
| Azalea (`seki-azalea`) | Sequoia & Kings Canyon National Parks | Summer is reservation-only; release rule not verified. |
| South Fork (`nps-sequoia-kings-canyon-national-parks-south-fork`) | Sequoia & Kings Canyon National Parks | Marked as booked on Recreation.gov, but no Recreation.gov listing matched |
| Oak Bottom RV (`nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-oak-bottom-rv`) | Whiskeytown National Recreation Area | Booking rule not known |
| Oak Bottom Tent (`nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-oak-bottom-tent`) | Whiskeytown National Recreation Area | Booking rule not known |
| Glacier Point Ski Hut (winter) (`yose-glacier-point-ski-hut`) | Yosemite National Park | Booking rule not known |
| Merced Lake High Sierra Camp (`yose-hsc-merced-lake`) | Yosemite National Park | Booking rule not known |
| Vogelsang High Sierra Camp (`yose-hsc-vogelsang`) | Yosemite National Park | Booking rule not known |
| Wawona Hotel (`yose-wawona-hotel`) | Yosemite National Park | Booking rule not known |
| White Wolf Lodge (`yose-white-wolf-lodge`) | Yosemite National Park | Booking rule not known |

## Booking rule or release time assumed (104)

| Campground | Park | Detail |
|---|---|---|
| Horton Creek (`rg-10007458`) | Alabama Hills (BLM) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Lightning Point Group (`rg-234553`) | Angeles National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Meadow Group (`rg-233366`) | Angeles National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Vern Whitaker Horse Camp (`sp-borrego-vern-whitaker-horse-camp`) | Anza-Borrego Desert State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| San Joaquin River Gorge Camping (`rg-10393446`) | Bakersfield Field Office (BLM) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Butano Trail Camp (`sp-butano-state-park-butano-trail-camp`) | Butano State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Castaic Lake (`sp-castaic-lake-state-recreation-area-castaic-lake`) | Castaic Lake State Recreation Area | No advance booking / rule not known |
| Santa Rosa Island Backcountry Beach Camping (`rg-261700`) | Channel Islands National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Landing Cove (`nps-channel-islands-national-park-santa-barbara-island-landing-cove`) | Channel Islands National Park (Santa Barbara Island) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Falcon Group (`rg-231947`) | Cleveland National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Devils Postpile Campground (`nps-devils-postpile-national-monument-devils-postpile-campground`) | Devils Postpile National Monument | 6 months ahead, new day opens daily at 7:00 AM PT |
| Loon Lake Chalet (`rg-232348`) | Eldorado National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Lovers Leap (`rg-10373442`) | Eldorado National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Van Vleck Bunkhouse (`rg-233104`) | Eldorado National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Wrights Lake Equestrian (`rg-251578`) | Eldorado National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Boat-in Campground (`sp-emerald-bay-state-park-eagle-boat-in-campground`) | Emerald Bay State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Indian Creek (`rg-272246`) | Indian Creek Recreation Area (BLM) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Agnew Horse Camp (`rg-232398`) | Inyo National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Agnew Meadows Group Camp (`rg-231956`) | Inyo National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| McGee Creek (`rg-232238`) | Inyo National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Dark Canyon (`rg-10192037`) | John Wayne National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Pinyon Flat (San Bernardino, CA) (`rg-10192122`) | John Wayne National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Curly Jack (`rg-234401`) | Klamath National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Sarah Totten (`rg-234400`) | Klamath National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Tree of Heaven (`rg-234455`) | Klamath National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Del Valle (`sp-lake-del-valle-state-recreation-area-del-valle`) | Lake Del Valle State Recreation Area | No advance booking / rule not known |
| Liberty Glen (`rg-233537`) | Lake Sonoma (Army Corps) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Crags (`nps-lassen-volcanic-national-park-crags`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Juniper Lake (`nps-lassen-volcanic-national-park-butte-juniper-lake`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Juniper Lake Group (`rg-234524`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Juniper Lake Stock Corral (`rg-233357`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Manzanita Lake (`lavo-manzanita`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT · note: Window not confirmed; 6 months assumed. |
| Summit Lake North (`lavo-summit--summit-lake-north`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Summit Lake South (`lavo-summit--summit-lake-south`) | Lassen Volcanic National Park | 6 months ahead, new day opens daily at 7:00 AM PT |
| Indian Well (`labe-indian-well`) | Lava Beds National Monument | No reservations: first come, first served |
| American Canyon (`rg-10323767`) | Los Padres National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Bushay Recreation Area (`rg-233437`) | Mendocino Lake (Army Corps) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Chekaka Recreation Area Lake Mendocino (`rg-233708`) | Mendocino Lake (Army Corps) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Mendocino Woodlands group camps (`sp-mendocino-woodlands-state-park-mendocino-woodlands-group-camps`) | Mendocino Woodlands State Park | No advance booking / rule not known |
| Medicine Lake Recreation Area (`rg-255303`) | Modoc National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Patterson Guard Station (`rg-10229798`) | Modoc National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Hazard Canyon Horse Camp (`sp-monta-a-de-oro-state-park-monta-a-de-hazard-canyon-horse-camp`) | Montaña de Oro State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Deer Flat Boat in (`rg-270421`) | New Hogan Lake (Army Corps) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Tuttletown Recreation Area (`rg-234072`) | New Melones Lake (Reclamation) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Crossroads (`rg-274288`) | Parker Strip Recreation Area (BLM) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Placerita Canyon Group Camp (`sp-placerita-canyon-state-park-placerita-canyon-group-camp`) | Placerita Canyon State Park | No advance booking / rule not known |
| Deanes Valley (`rg-10192042`) | Plumas National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Mill Creek (`rg-10114392`) | Plumas National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Red Feather California (`rg-232267`) | Plumas National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Ross (`rg-10192142`) | Plumas National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Sundew (`rg-10110742`) | Plumas National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Camp Lisa Group Camp (`sp-plumas-eureka-state-park-plumas-camp-lisa-group-camp`) | Plumas-Eureka State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Coast Camp (`pore-backcountry--coast-camp`) | Point Reyes National Seashore | 3 months ahead, new day opens daily at 7:00 AM PT · note: Three months to the day. Release time assumed 7:00 AM Pacific. |
| Glen Camp (`pore-backcountry--glen-camp`) | Point Reyes National Seashore | 3 months ahead, new day opens daily at 7:00 AM PT · note: Three months to the day. Release time assumed 7:00 AM Pacific. |
| Sky Camp (`pore-backcountry--sky-camp`) | Point Reyes National Seashore | 3 months ahead, new day opens daily at 7:00 AM PT · note: Three months to the day. Release time assumed 7:00 AM Pacific. |
| Wildcat Camp (`pore-backcountry--wildcat-camp`) | Point Reyes National Seashore | 3 months ahead, new day opens daily at 7:00 AM PT · note: Three months to the day. Release time assumed 7:00 AM Pacific. |
| Slate Creek Trail Camp (`sp-portola-redwoods-state-park-portola-slate-creek-trail-camp`) | Portola Redwoods State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Joshua Group Camp (`sp-saddleback-butte-state-park-saddleback-joshua-group-camp`) | Saddleback Butte State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Madrone Group Camp (`sp-samuel-p-taylor-state-park-samuel-p-madrone-group-camp`) | Samuel P. Taylor State Park | 6 months ahead, new day opens daily at 8:00 AM PT |
| Circle X Ranch group camp (`nps-santa-monica-mountains-national-recreation-area-circle-x-ranch-group-camp`) | Santa Monica Mountains National Recreation Area | 6 months ahead, new day opens daily at 7:00 AM PT |
| South Fork (`nps-sequoia-kings-canyon-national-parks-south-fork`) | Sequoia & Kings Canyon National Parks | 6 months ahead, new day opens daily at 7:00 AM PT |
| Hungry Gulch (`rg-232794`) | Sequoia National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Live Oak (`rg-232790`) | Sequoia National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Live Oak South (`rg-234323`) | Sequoia National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Oak Flat Lookout (`rg-234601`) | Sequoia National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Pioneer Point (`rg-232793`) | Sequoia National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Poso Guard Station Cabin (`rg-234224`) | Sequoia National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Eagle Creek (`rg-10157211`) | Shasta-Trinity National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Little Mt. Hoffman Lookout (`rg-234436`) | Shasta-Trinity National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Mariners Point Group (`rg-273755`) | Shasta-Trinity National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Crane Valley (`rg-232909`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Dirt Flat (`rg-233839`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Dry Gulch (`rg-233842`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Fish Creek (`rg-232820`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Rock Creek (`rg-232818`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Sweetwater (`rg-232877`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Texas Flats (`rg-232879`) | Sierra National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Miller Canyon Group Camps (`sp-silverwood-lake-state-recreation-area-silverwood-miller-canyon-group-camps`) | Silverwood Lake State Recreation Area | 6 months ahead, new day opens daily at 8:00 AM PT |
| Bear Basin Lookout and Cabin (`rg-234262`) | Six Rivers National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Fir Cove (`rg-233218`) | Six Rivers National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Mad River (`rg-234650`) | Six Rivers National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Sandy Flat - Utica Reservoir (`rg-10357111`) | Stanislaus National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Union West - Union Reservoir (`rg-10357087`) | Stanislaus National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Waka Lu Hep Yo (`rg-10357105`) | Stanislaus National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Pines Group Site - Stony Gorge Reservoir (`rg-233183`) | Stony Gorge Reservoir (Reclamation) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Boyington Mill (`rg-234113`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| East Meadow (`rg-232767`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Findley (`rg-232757`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Fir Top (`rg-232756`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Little Lasier Meadows (`rg-233130`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Pass Creek (`rg-232766`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Ramshorn (`rg-234543`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Sardine Peak Lookout (`rg-252037`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Sierra (`rg-234545`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Woodcamp (`rg-232759`) | Tahoe National Forest | 6 months ahead, new day opens daily at 7:00 AM PT |
| Junction City (`rg-10382266`) | Trinity (BLM) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Steel Bridge (`rg-10382318`) | Trinity (BLM) | 6 months ahead, new day opens daily at 7:00 AM PT |
| Oak Bottom RV (`nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-oak-bottom-rv`) | Whiskeytown National Recreation Area | No advance booking / rule not known |
| Oak Bottom Tent (`nps-whiskeytown-national-recreation-area-brandy-creek-dry-creek-oak-bottom-tent`) | Whiskeytown National Recreation Area | No advance booking / rule not known |
| Camp 4 (walk-in) (`yose-camp4`) | Yosemite National Park | 7 days ahead, daily at 7:00 AM PT · note: Opens one week before arrival (release time assumed 7:00 AM Pacific). |
| Curry Village (tent cabins, cabins, rooms) (`yose-curry-village`) | Yosemite National Park | 366 days ahead, daily (time of day not published) |
| Housekeeping Camp (`yose-housekeeping-camp`) | Yosemite National Park | 366 days ahead, daily (time of day not published) |
| The Ahwahnee (hotel) (`yose-ahwahnee`) | Yosemite National Park | 366 days ahead, daily (time of day not published) |
| Yosemite Valley Lodge (`yose-valley-lodge`) | Yosemite National Park | 366 days ahead, daily (time of day not published) |

## Notes that still need confirming (5)

| Campground | Park | Detail |
|---|---|---|
| Scorpion Anchorage (Santa Cruz Island) (`chis-scorpion`) | Channel Islands National Park | Family sites 6 months ahead; group sites reported as 6 or 12 months. 7 consecutive nights max. |
| Jumbo Rocks (`jotr-jumbo-rocks`) | Joshua Tree National Park | Confirm current rule on the NPS page. |
| Pinnacles Campground (`pinn-campground`) | Pinnacles National Park | Individual sites 6 months ahead, group sites up to 12 months (third-party report). |
| Azalea (`seki-azalea`) | Sequoia & Kings Canyon National Parks | Summer is reservation-only; release rule not verified. |
| Lodgepole (`seki-lodgepole`) | Sequoia & Kings Canyon National Parks | One source says standard Sequoia/Kings Canyon sites open one month ahead on the 15th at 7:00 AM Pacific. Older sources describe a 6-month window. Confirm on Recreation.gov. |

## Season not published (121)

| Campground | Park | Detail |
|---|---|---|
| Crowley Lake (`rg-10007462`) | Alabama Hills (BLM) | No season for 2027 |
| Pleasant Valley Pit (`rg-14902`) | Alabama Hills (BLM) | No season for 2027 |
| Chilao - Manzanita Loop (`rg-10370456`) | Angeles National Forest | No season for 2027 |
| Blair Valley (`sp-borrego-blair-valley`) | Anza-Borrego Desert State Park | No season for 2027 |
| Culp Valley (`sp-borrego-culp-valley`) | Anza-Borrego Desert State Park | No season for 2027 |
| Mountain Palm Springs (`sp-borrego-mountain-palm-springs`) | Anza-Borrego Desert State Park | No season for 2027 |
| San Joaquin River Gorge Camping (`rg-10393446`) | Bakersfield Field Office (BLM) | No season for 2027 |
| Aholul Group (`rg-14807`) | Bureau of Land Management | No season for 2027 |
| Chimney Creek (`rg-14791`) | Bureau of Land Management | No season for 2027 |
| Coon Hollow (`rg-15180`) | Bureau of Land Management | No season for 2027 |
| Corn Springs (`rg-15179`) | Bureau of Land Management | No season for 2027 |
| Dodge Reservoir (`rg-14887`) | Bureau of Land Management | No season for 2027 |
| Equestrian (`rg-14808`) | Bureau of Land Management | No season for 2027 |
| Honeydew Creek (`rg-262781`) | Bureau of Land Management | No season for 2027 |
| Kcl (`rg-14804`) | Bureau of Land Management | No season for 2027 |
| Long Valley (`rg-14792`) | Bureau of Land Management | No season for 2027 |
| Rainbow Basin/Owl Canyon (`rg-15172`) | Bureau of Land Management | No season for 2027 |
| Sawtooth Canyon (`rg-274437`) | Bureau of Land Management | No season for 2027 |
| Selby (`rg-14805`) | Bureau of Land Management | No season for 2027 |
| T.K. Jones Campground and Boat Launch (`rg-201883`) | Bureau of Land Management | No season for 2027 |
| Walker Pass (`rg-14790`) | Bureau of Land Management | No season for 2027 |
| Wiley's Well (`rg-15181`) | Bureau of Land Management | No season for 2027 |
| Ya-Gub-Weh-Tuh (`rg-14806`) | Bureau of Land Management | No season for 2027 |
| Sunrise Point Campground (`sp-candlestick-point-state-recreation-area-sunrise-point-campground`) | Candlestick Point State Recreation Area | No season for 2027 |
| Cape Lookout (`or-cape-lookout-state-park`) | Cape Lookout State Park | Season shown is from 2026: Temporarily closed — Effective Aug 3, 2026 Cape Lookout State Park closed on Aug. 3 for park improvements funded by Oregon-issued General Obligation Bonds (GO Bonds). The closure includes: Campground |
| Castaic Lake (`sp-castaic-lake-state-recreation-area-castaic-lake`) | Castaic Lake State Recreation Area | No season for 2027 |
| Caswell Memorial (`sp-caswell-memorial-state-park-caswell-memorial`) | Caswell Memorial State Park | No season for 2027 |
| Boulder Oaks Eqst (`rg-231948`) | Cleveland National Forest | No season for 2027 |
| Falcon Group (`rg-231947`) | Cleveland National Forest | No season for 2027 |
| Colusa-Sacramento River (`sp-colusa-sacramento-river-state-recreation-area-colusa-sacramento-river`) | Colusa-Sacramento River State Recreation Area | No season for 2027 |
| Group Campsites (`sp-colusa-sacramento-river-state-recreation-area-group-campsites`) | Colusa-Sacramento River State Recreation Area | No season for 2027 |
| Boat-in Campground (`sp-emerald-bay-state-park-eagle-boat-in-campground`) | Emerald Bay State Park | Season shown is from 2026: Summer (closed for the 2026 season) |
| Government Island (`or-government-island-state-recreation-area`) | Government Island State Recreation Area | No season for 2027 |
| Hungry Valley (`sp-hungry-valley-state-vehicular-recreation-area-hungry-valley`) | Hungry Valley State Vehicular Recreation Area | No season for 2027 |
| Gecko (`rg-272108`) | Imperial Sand Dunes (BLM) | No season for 2027 |
| Keyhole (`rg-272177`) | Imperial Sand Dunes (BLM) | No season for 2027 |
| Midway (`rg-272178`) | Imperial Sand Dunes (BLM) | No season for 2027 |
| Roadrunner (`rg-272179`) | Imperial Sand Dunes (BLM) | No season for 2027 |
| Indian Grinding Rock (`sp-indian-grinding-rock-state-historic-park-indian-grinding-rock`) | Indian Grinding Rock State Historic Park | No season for 2027 |
| Agnew Horse Camp (`rg-232398`) | Inyo National Forest | No season for 2027 |
| Agnew Meadows Group Camp (`rg-231956`) | Inyo National Forest | No season for 2027 |
| McGee Creek (`rg-232238`) | Inyo National Forest | No season for 2027 |
| Dark Canyon (`rg-10192037`) | John Wayne National Forest | No season for 2027 |
| Pinyon Flat (San Bernardino, CA) (`rg-10192122`) | John Wayne National Forest | No season for 2027 |
| Big Flat (`rg-234992`) | Klamath National Forest | No season for 2027 |
| Hotelling (`rg-234994`) | Klamath National Forest | No season for 2027 |
| Del Valle (`sp-lake-del-valle-state-recreation-area-del-valle`) | Lake Del Valle State Recreation Area | No season for 2027 |
| Liberty Glen (`rg-233537`) | Lake Sonoma (Army Corps) | No season for 2027 |
| Crags (`nps-lassen-volcanic-national-park-crags`) | Lassen Volcanic National Park | Season shown is from 2026: Not listed on the NPS Lassen campground page (2026) |
| Juniper Lake Stock Corral (`rg-233357`) | Lassen Volcanic National Park | No season for 2027 |
| Rancho Nuevo (`rg-242881`) | Los Padres National Forest | No season for 2027 |
| Manchester Group Camp (`sp-manchester-state-park-manchester-group-camp`) | Manchester State Park | No season for 2027 |
| Bushay Recreation Area (`rg-233437`) | Mendocino Lake (Army Corps) | No season for 2027 |
| Chekaka Recreation Area Lake Mendocino (`rg-233708`) | Mendocino Lake (Army Corps) | No season for 2027 |
| Davis Flat (`rg-10221637`) | Mendocino National Forest | No season for 2027 |
| Deer Valley (`rg-10341422`) | Mendocino National Forest | No season for 2027 |
| Dixie Glade (`rg-10221642`) | Mendocino National Forest | No season for 2027 |
| Fouts (`rg-10221647`) | Mendocino National Forest | No season for 2027 |
| Howard Lake (`rg-10341441`) | Mendocino National Forest | No season for 2027 |
| Howard Meadows (`rg-10341443`) | Mendocino National Forest | No season for 2027 |
| Letts Lake (`rg-10221652`) | Mendocino National Forest | No season for 2027 |
| Little Doe (`rg-10341445`) | Mendocino National Forest | No season for 2027 |
| Little Stony (`rg-10221657`) | Mendocino National Forest | No season for 2027 |
| Mill Creek (`rg-10221662`) | Mendocino National Forest | No season for 2027 |
| Mill Valley (`rg-10221667`) | Mendocino National Forest | No season for 2027 |
| North Fork (`rg-10221672`) | Mendocino National Forest | No season for 2027 |
| Penny Pines (`rg-10341449`) | Mendocino National Forest | No season for 2027 |
| South Fork (`rg-10221677`) | Mendocino National Forest | No season for 2027 |
| Hazard Canyon Horse Camp (`sp-monta-a-de-oro-state-park-monta-a-de-hazard-canyon-horse-camp`) | Montaña de Oro State Park | No season for 2027 |
| Deer Flat Boat in (`rg-270421`) | New Hogan Lake (Army Corps) | No season for 2027 |
| Tuttletown Recreation Area (`rg-234072`) | New Melones Lake (Reclamation) | No season for 2027 |
| Ocotillo Wells (`sp-ocotillo-wells-state-vehicular-recreation-area-ocotillo-wells`) | Ocotillo Wells State Vehicular Recreation Area | No season for 2027 |
| Placerita Canyon Group Camp (`sp-placerita-canyon-state-park-placerita-canyon-group-camp`) | Placerita Canyon State Park | No season for 2027 |
| Conklin Park Family (`rg-10192027`) | Plumas National Forest | No season for 2027 |
| Crocker (`rg-10192032`) | Plumas National Forest | No season for 2027 |
| Deanes Valley (`rg-10192042`) | Plumas National Forest | No season for 2027 |
| Laufman Family (`rg-10192077`) | Plumas National Forest | No season for 2027 |
| Meadow Camp (`rg-10192102`) | Plumas National Forest | No season for 2027 |
| Meadow View Family (`rg-10192092`) | Plumas National Forest | No season for 2027 |
| Mill Creek (`rg-10114392`) | Plumas National Forest | No season for 2027 |
| Camp Lisa Group Camp (`sp-plumas-eureka-state-park-plumas-camp-lisa-group-camp`) | Plumas-Eureka State Park | No season for 2027 |
| Upper Jamison Creek (`sp-plumas-eureka-state-park-plumas-eureka`) | Plumas-Eureka State Park | Season shown is from 2026: Memorial Day – Labor Day (closed from Sep 8, 2026) |
| Slate Creek Trail Camp (`sp-portola-redwoods-state-park-portola-slate-creek-trail-camp`) | Portola Redwoods State Park | No season for 2027 |
| Madrone Group Camp (`sp-samuel-p-taylor-state-park-samuel-p-madrone-group-camp`) | Samuel P. Taylor State Park | No season for 2027 |
| Buckeye Flat (`nps-sequoia-kings-canyon-national-parks-buckeye-flat`) | Sequoia & Kings Canyon National Parks | No season for 2027 |
| Dorst Creek (`seki-dorst`) | Sequoia & Kings Canyon National Parks | No season for 2027 |
| Grouse Valley Cabins (`rg-233325`) | Sequoia National Forest | No season for 2027 |
| Live Oak (`rg-232790`) | Sequoia National Forest | No season for 2027 |
| Live Oak South (`rg-234323`) | Sequoia National Forest | No season for 2027 |
| Oak Flat Lookout (`rg-234601`) | Sequoia National Forest | No season for 2027 |
| Poso Guard Station Cabin (`rg-234224`) | Sequoia National Forest | No season for 2027 |
| Beehive Dispersed Area (`rg-10157490`) | Shasta-Trinity National Forest | No season for 2027 |
| Gregory Beach Dispersed Area (`rg-10157230`) | Shasta-Trinity National Forest | No season for 2027 |
| Jones Valley Inlet Dispersed Area (`rg-10157273`) | Shasta-Trinity National Forest | No season for 2027 |
| Jones Valley Inlet West Dispersed Area (`rg-10157316`) | Shasta-Trinity National Forest | No season for 2027 |
| Mariners Point Group (`rg-273755`) | Shasta-Trinity National Forest | No season for 2027 |
| Salt Creek Dispersed Area (`rg-10157438`) | Shasta-Trinity National Forest | No season for 2027 |
| Crane Valley (`rg-232909`) | Sierra National Forest | No season for 2027 |
| Fish Creek (`rg-232820`) | Sierra National Forest | No season for 2027 |
| Sweetwater (`rg-232877`) | Sierra National Forest | No season for 2027 |
| Texas Flats (`rg-232879`) | Sierra National Forest | No season for 2027 |
| Miller Canyon Group Camps (`sp-silverwood-lake-state-recreation-area-silverwood-miller-canyon-group-camps`) | Silverwood Lake State Recreation Area | No season for 2027 |
| Sinkyone primitive campgrounds (`sp-sinkyone-wilderness-state-park-sinkyone-primitive-campgrounds`) | Sinkyone Wilderness State Park | No season for 2027 |
| Fir Cove (`rg-233218`) | Six Rivers National Forest | Season shown is from 2025: 05/19/2025 – 09/08/2025. Closed during winter months |
| Grassy Flat (`rg-232245`) | Six Rivers National Forest | Season shown is from 2025: 05/17/2025 – 09/19/2025. Closed for winter months |
| Mad River (`rg-234650`) | Six Rivers National Forest | Season shown is from 2025: 05/19/2025 – 09/08/2025. Closed during winter months |
| Patrick Creek (`rg-232316`) | Six Rivers National Forest | Season shown is from 2025: 05/17/2025 – 09/19/2025. Closed during winter months |
| Pines (`rg-245528`) | Stanislaus National Forest | No season for 2027 |
| Sandy Flat - Utica Reservoir (`rg-10357111`) | Stanislaus National Forest | No season for 2027 |
| South Fork (`rg-245526`) | Stanislaus National Forest | No season for 2027 |
| Stanislaus River (`rg-245493`) | Stanislaus National Forest | No season for 2027 |
| Union West - Union Reservoir (`rg-10357087`) | Stanislaus National Forest | No season for 2027 |
| Waka Lu Hep Yo (`rg-10357105`) | Stanislaus National Forest | No season for 2027 |
| Pines Group Site - Stony Gorge Reservoir (`rg-233183`) | Stony Gorge Reservoir (Reclamation) | No season for 2027 |
| Madrone Cove Boat-In (`rg-10040022`) | Tahoe National Forest | No season for 2027 |
| Sardine Peak Lookout (`rg-252037`) | Tahoe National Forest | No season for 2027 |
| Sierra (`rg-234545`) | Tahoe National Forest | No season for 2027 |
| Tahoe State Recreation Area (`sp-tahoe-state-recreation-area-tahoe-state-recreation-area`) | Tahoe State Recreation Area | Season shown is from 2026: Summer; closed for the 2026 season |
| Musch Trail Camp (`sp-topanga-state-park-musch-trail-camp`) | Topanga State Park | Season shown is from 2026: Open (storm closure lifted by 12/03/2026) |
| Junction City (`rg-10382266`) | Trinity (BLM) | No season for 2027 |
| Steel Bridge (`rg-10382318`) | Trinity (BLM) | No season for 2027 |

## Campsite count missing or sources disagree (146)

| Campground | Park | Detail |
|---|---|---|
| Blair Valley (`sp-borrego-blair-valley`) | Anza-Borrego Desert State Park | No campsite count |
| Culp Valley (`sp-borrego-culp-valley`) | Anza-Borrego Desert State Park | No campsite count |
| Fish Creek (`sp-anza-borrego-desert-state-park-tamarisk-grove-bow-willow-fish-creek--fish-creek`) | Anza-Borrego Desert State Park | No campsite count |
| Mountain Palm Springs (`sp-borrego-mountain-palm-springs`) | Anza-Borrego Desert State Park | No campsite count |
| Sheep Canyon (`sp-borrego-sheep-canyon`) | Anza-Borrego Desert State Park | No campsite count |
| Vern Whitaker Horse Camp (`sp-borrego-vern-whitaker-horse-camp`) | Anza-Borrego Desert State Park | No campsite count |
| Lower Lake Clementine Boat-In (`sp-auburn-state-recreation-area-lower-lake-clementine-boat-in`) | Auburn State Recreation Area | No campsite count |
| Ruck-A-Chucky (`sp-auburn-state-recreation-area-ruck-a-chucky`) | Auburn State Recreation Area | No campsite count |
| Big Basin (`sp-big-basin-redwoods-state-park-big-basin`) | Big Basin Redwoods State Park | No campsite count |
| Aholul Group (`rg-14807`) | Bureau of Land Management | No campsite count |
| Chimney Creek (`rg-14791`) | Bureau of Land Management | No campsite count |
| Coon Hollow (`rg-15180`) | Bureau of Land Management | No campsite count |
| Corn Springs (`rg-15179`) | Bureau of Land Management | No campsite count |
| Cottonwood (`rg-15083`) | Bureau of Land Management | No campsite count |
| Dodge Reservoir (`rg-14887`) | Bureau of Land Management | No campsite count |
| Equestrian (`rg-14808`) | Bureau of Land Management | No campsite count |
| Honeydew Creek (`rg-262781`) | Bureau of Land Management | No campsite count |
| Kcl (`rg-14804`) | Bureau of Land Management | No campsite count |
| Long Valley (`rg-14792`) | Bureau of Land Management | No campsite count |
| Mattole (`rg-262790`) | Bureau of Land Management | No campsite count |
| Nadelos (`rg-262791`) | Bureau of Land Management | No campsite count |
| Pit River (`rg-14770`) | Bureau of Land Management | No campsite count |
| Rainbow Basin/Owl Canyon (`rg-15172`) | Bureau of Land Management | No campsite count |
| Ramhorn Springs (`rg-14888`) | Bureau of Land Management | No campsite count |
| Sawtooth Canyon (`rg-274437`) | Bureau of Land Management | No campsite count |
| Selby (`rg-14805`) | Bureau of Land Management | No campsite count |
| Steiner Flat Primitive (`rg-15072`) | Bureau of Land Management | No campsite count |
| T.K. Jones Campground and Boat Launch (`rg-201883`) | Bureau of Land Management | No campsite count |
| Tolkan (`rg-262792`) | Bureau of Land Management | No campsite count |
| Wailaki (`rg-262793`) | Bureau of Land Management | No campsite count |
| Walker Pass (`rg-14790`) | Bureau of Land Management | No campsite count |
| Wiley's Well (`rg-15181`) | Bureau of Land Management | No campsite count |
| Ya-Gub-Weh-Tuh (`rg-14806`) | Bureau of Land Management | No campsite count |
| Sunrise Point Campground (`sp-candlestick-point-state-recreation-area-sunrise-point-campground`) | Candlestick Point State Recreation Area | No campsite count |
| Castaic Lake (`sp-castaic-lake-state-recreation-area-castaic-lake`) | Castaic Lake State Recreation Area | No campsite count |
| Castle Rock Trail Camp (`sp-castle-rock-state-park-castle-rock-trail-camp`) | Castle Rock State Park | No campsite count |
| Del Norte (backcountry) (`nps-channel-islands-national-park-santa-cruz-island-del-norte-backcountry`) | Channel Islands National Park (Santa Cruz Island) | No campsite count |
| Colusa-Sacramento River (`sp-colusa-sacramento-river-state-recreation-area-colusa-sacramento-river`) | Colusa-Sacramento River State Recreation Area | No campsite count |
| Group Campsites (`sp-colusa-sacramento-river-state-recreation-area-group-campsites`) | Colusa-Sacramento River State Recreation Area | No campsite count |
| Mahogany Flat (`nps-death-valley-national-park-thorndike-mahogany-flat--mahogany-flat`) | Death Valley National Park | No campsite count |
| Dockweiler RV Campground (`sp-dockweiler-state-beach-dockweiler-rv-campground`) | Dockweiler State Beach | No campsite count |
| Boat-in Campground (`sp-emerald-bay-state-park-eagle-boat-in-campground`) | Emerald Bay State Park | No campsite count |
| Group Campground (`sp-fort-tejon-state-historic-park-group-campground`) | Fort Tejon State Historic Park | No campsite count |
| Hatfield Walk-in (`sp-george-j-hatfield-state-recreation-area-hatfield-walk-in`) | George J. Hatfield State Recreation Area | No campsite count |
| Government Island (`or-government-island-state-recreation-area`) | Government Island State Recreation Area | No campsite count |
| San Simeon Creek (`sp-hearst-san-simeon-state-park-washburn-san-simeon-creek--san-simeon-creek`) | Hearst San Simeon State Park | Counts disagree: The Dyrt lists 66 |
| Dowdy Ranch (`sp-henry-w-coe-state-park-dowdy-ranch-hunting-hollow--dowdy-ranch`) | Henry W. Coe State Park | No campsite count |
| Hunting Hollow (`sp-henry-w-coe-state-park-dowdy-ranch-hunting-hollow--hunting-hollow`) | Henry W. Coe State Park | No campsite count |
| Albee Creek (`sp-humboldt-redwoods-state-park-burlington-albee-creek-hidden-springs--albee-creek`) | Humboldt Redwoods State Park | No campsite count |
| Hungry Valley (`sp-hungry-valley-state-vehicular-recreation-area-hungry-valley`) | Hungry Valley State Vehicular Recreation Area | No campsite count |
| Gecko (`rg-272108`) | Imperial Sand Dunes (BLM) | No campsite count |
| Keyhole (`rg-272177`) | Imperial Sand Dunes (BLM) | No campsite count |
| Midway (`rg-272178`) | Imperial Sand Dunes (BLM) | No campsite count |
| Roadrunner (`rg-272179`) | Imperial Sand Dunes (BLM) | No campsite count |
| Indian Grinding Rock (`sp-indian-grinding-rock-state-historic-park-indian-grinding-rock`) | Indian Grinding Rock State Historic Park | No campsite count |
| Holcomb Valley (`rg-249733`) | John Wayne National Forest | No campsite count |
| Black Rock (`jotr-black-rock`) | Joshua Tree National Park | Counts disagree: plus equestrian sites; NPS 99, Recreation.gov lists 94 |
| Cottonwood (`nps-joshua-tree-national-park-cottonwood`) | Joshua Tree National Park | Counts disagree: NPS 62, Recreation.gov lists 59 |
| Indian Cove (`jotr-indian-cove`) | Joshua Tree National Park | Counts disagree: NPS 101, Recreation.gov lists 97 |
| Jumbo Rocks (`jotr-jumbo-rocks`) | Joshua Tree National Park | Counts disagree: NPS 124, Recreation.gov lists 119 |
| Ryan (`nps-joshua-tree-national-park-ryan`) | Joshua Tree National Park | Counts disagree: reservations required year-round; NPS 31, Recreation.gov lists 30 |
| Big Flat (`rg-234992`) | Klamath National Forest | No campsite count |
| Hotelling (`rg-234994`) | Klamath National Forest | No campsite count |
| Del Valle (`sp-lake-del-valle-state-recreation-area-del-valle`) | Lake Del Valle State Recreation Area | No campsite count |
| Butte Lake (`nps-lassen-volcanic-national-park-butte-lake`) | Lassen Volcanic National Park | Counts disagree: all sites reservable; NPS 101, Recreation.gov lists 79 |
| Crags (`nps-lassen-volcanic-national-park-crags`) | Lassen Volcanic National Park | No campsite count |
| Manzanita Lake (`lavo-manzanita`) | Lassen Volcanic National Park | Counts disagree: NPS 179; Recreation.gov lists 170 |
| Southwest - Winter/Spring (`rg-10339029`) | Lassen Volcanic National Park | No campsite count |
| Horseshoe Springs (`rg-252747`) | Los Padres National Forest | No campsite count |
| Rancho Nuevo (`rg-242881`) | Los Padres National Forest | No campsite count |
| Manchester (`sp-manchester-state-park-manchester`) | Manchester State Park | No campsite count |
| Manchester Group Camp (`sp-manchester-state-park-manchester-group-camp`) | Manchester State Park | No campsite count |
| McConnell (`sp-mcconnell-state-recreation-area-mcconnell`) | McConnell State Recreation Area | No campsite count |
| Fuller Grove Group (`rg-242349`) | Mendocino National Forest | No campsite count |
| Millerton Lake (`sp-millerton-lake-state-recreation-area-millerton-lake`) | Millerton Lake State Recreation Area | Counts disagree: from loop site ranges (1–148); Hipcamp lists 135 |
| Lassen Creek (`rg-246172`) | Modoc National Forest | No campsite count |
| Morro Strand (`sp-morro-strand-state-beach-morro-strand`) | Morro Strand State Beach | Counts disagree: AAA lists 104 |
| Pantoll (`sp-mount-tamalpais-state-park-pantoll-steep-ravine--pantoll`) | Mount Tamalpais State Park | No campsite count |
| Navarro Beach (`sp-navarro-river-redwoods-state-park-navarro-beach`) | Navarro River Redwoods State Park | No campsite count |
| Paul Dimmick (`sp-navarro-river-redwoods-state-park-paul-dimmick`) | Navarro River Redwoods State Park | No campsite count |
| Ocotillo Wells (`sp-ocotillo-wells-state-vehicular-recreation-area-ocotillo-wells`) | Ocotillo Wells State Vehicular Recreation Area | No campsite count |
| Pfeiffer Big Sur (`sp-pfeiffer`) | Pfeiffer Big Sur State Park | Counts disagree: AAA lists 218 |
| Pinnacles Campground (`pinn-campground`) | Pinnacles National Park | Counts disagree: NPS: 99 tent, 36 RV, 14 group; Recreation.gov lists 134 |
| Placerita Canyon Group Camp (`sp-placerita-canyon-state-park-placerita-canyon-group-camp`) | Placerita Canyon State Park | No campsite count |
| Camp Lisa Group Camp (`sp-plumas-eureka-state-park-plumas-camp-lisa-group-camp`) | Plumas-Eureka State Park | No campsite count |
| Thornhill Broome (`sp-point-mugu-state-park-thornhill-broome-sycamore-canyon--thornhill-broome`) | Point Mugu State Park | No campsite count |
| Slate Creek Trail Camp (`sp-portola-redwoods-state-park-portola-slate-creek-trail-camp`) | Portola Redwoods State Park | No campsite count |
| Dawn Redwood Group Camp (`sp-richardson-grove-state-park-richardson-grove--dawn-redwood-group-camp`) | Richardson Grove State Park | No campsite count |
| Huckleberry (`sp-richardson-grove-state-park-richardson-grove--huckleberry`) | Richardson Grove State Park | No campsite count |
| Madrone (`sp-richardson-grove-state-park-richardson-grove--madrone`) | Richardson Grove State Park | No campsite count |
| Oak Flat (`sp-richardson-grove-state-park-richardson-grove--oak-flat`) | Richardson Grove State Park | No campsite count |
| Saddleback Butte (`sp-saddleback-butte-state-park-saddleback-butte`) | Saddleback Butte State Park | Counts disagree: 37 first-come sites (parks.ca.gov); Hipcamp lists 51 |
| Corvina Beach (`sp-salton-sea-state-recreation-area-mecca-beach-corvina-beach--corvina-beach`) | Salton Sea State Recreation Area | No campsite count |
| Headquarters (`sp-salton-sea-state-recreation-area-mecca-beach-corvina-beach--headquarters`) | Salton Sea State Recreation Area | No campsite count |
| Mecca Beach (`sp-salton-sea-state-recreation-area-mecca-beach-corvina-beach--mecca-beach`) | Salton Sea State Recreation Area | No campsite count |
| Madrone Group Camp (`sp-samuel-p-taylor-state-park-samuel-p-madrone-group-camp`) | Samuel P. Taylor State Park | No campsite count |
| San Clemente (`sp-san-clemente-state-beach-san-clemente`) | San Clemente State Beach | No campsite count |
| Medeiros (`sp-san-luis-reservoir-state-recreation-area-basalt-medeiros--medeiros`) | San Luis Reservoir State Recreation Area | No campsite count |
| San Mateo (`sp-san-onofre-state-beach-san-mateo`) | San Onofre State Beach | No campsite count |
| San Onofre Bluffs (`sp-san-onofre-state-beach-san-onofre-bluffs`) | San Onofre State Beach | No campsite count |
| South Fork (`nps-sequoia-kings-canyon-national-parks-south-fork`) | Sequoia & Kings Canyon National Parks | No campsite count |
| Evans Flat (`rg-242602`) | Sequoia National Forest | No campsite count |
| Hungry Gulch (`rg-232794`) | Sequoia National Forest | No campsite count |
| Castle Lake (`rg-238361`) | Shasta-Trinity National Forest | No campsite count |
| Eagle Creek (`rg-10157211`) | Shasta-Trinity National Forest | No campsite count |
| Mariners Point Group (`rg-273755`) | Shasta-Trinity National Forest | No campsite count |
| Ridgeville Boat-In (`rg-238302`) | Shasta-Trinity National Forest | No campsite count |
| Miller Canyon Group Camps (`sp-silverwood-lake-state-recreation-area-silverwood-miller-canyon-group-camps`) | Silverwood Lake State Recreation Area | No campsite count |
| Sinkyone primitive campgrounds (`sp-sinkyone-wilderness-state-park-sinkyone-primitive-campgrounds`) | Sinkyone Wilderness State Park | No campsite count |
| Nordheimer Main (`rg-239655`) | Six Rivers National Forest | No campsite count |
| North Fork (`rg-239619`) | Six Rivers National Forest | No campsite count |
| Baker (`rg-245551`) | Stanislaus National Forest | No campsite count |
| Beardsley Dam (`rg-245552`) | Stanislaus National Forest | No campsite count |
| Brightman Flat (`rg-245554`) | Stanislaus National Forest | No campsite count |
| Cascade Creek (`rg-245555`) | Stanislaus National Forest | No campsite count |
| Clark Fork (`rg-245556`) | Stanislaus National Forest | No campsite count |
| Dardanelle (`rg-245558`) | Stanislaus National Forest | No campsite count |
| Deadman (`rg-245559`) | Stanislaus National Forest | No campsite count |
| Eureka Valley (`rg-245560`) | Stanislaus National Forest | No campsite count |
| Fence Creek (`rg-245561`) | Stanislaus National Forest | No campsite count |
| Fraser Flat (`rg-245538`) | Stanislaus National Forest | No campsite count |
| Herring Creek (`rg-245563`) | Stanislaus National Forest | No campsite count |
| Hull Creek (`rg-245539`) | Stanislaus National Forest | No campsite count |
| Lumsden Bridge (`rg-245525`) | Stanislaus National Forest | No campsite count |
| Mill Creek (`rg-245565`) | Stanislaus National Forest | No campsite count |
| Niagara Creek (`rg-245566`) | Stanislaus National Forest | No campsite count |
| Niagara OHV (`rg-245567`) | Stanislaus National Forest | No campsite count |
| Pigeon Flat (`rg-245568`) | Stanislaus National Forest | No campsite count |
| Pines (`rg-245528`) | Stanislaus National Forest | No campsite count |
| Sand Bar Flat (`rg-245541`) | Stanislaus National Forest | No campsite count |
| Sand Flat (`rg-245570`) | Stanislaus National Forest | No campsite count |
| South Fork (`rg-245526`) | Stanislaus National Forest | No campsite count |
| Stanislaus River (`rg-245493`) | Stanislaus National Forest | No campsite count |
| West Ridge Trail Camp (`sp-the-forest-of-nisene-marks-state-park-west-ridge-trail-camp`) | The Forest of Nisene Marks State Park | No campsite count |
| Tolowa Dunes (`sp-tolowa-dunes-state-park-tolowa-dunes`) | Tolowa Dunes State Park | No campsite count |
| Musch Trail Camp (`sp-topanga-state-park-musch-trail-camp`) | Topanga State Park | No campsite count |
| Turlock Lake (`sp-turlock-lake-state-recreation-area-turlock-lake`) | Turlock Lake State Recreation Area | No campsite count |
| Willamette Mission (`or-willamette-mission-state-park`) | Willamette Mission State Park | No campsite count |
| Woodson Bridge (`sp-woodson-bridge-state-recreation-area-woodson-bridge`) | Woodson Bridge State Recreation Area | Counts disagree: plus 1 group site; RVezy lists 41 |
| Curry Village (tent cabins, cabins, rooms) (`yose-curry-village`) | Yosemite National Park | No campsite count |
| Glacier Point Ski Hut (winter) (`yose-glacier-point-ski-hut`) | Yosemite National Park | No campsite count |
| Merced Lake High Sierra Camp (`yose-hsc-merced-lake`) | Yosemite National Park | No campsite count |
| The Ahwahnee (hotel) (`yose-ahwahnee`) | Yosemite National Park | No campsite count |
| Vogelsang High Sierra Camp (`yose-hsc-vogelsang`) | Yosemite National Park | No campsite count |
| Wawona Hotel (`yose-wawona-hotel`) | Yosemite National Park | No campsite count |
| White Wolf Lodge (`yose-white-wolf-lodge`) | Yosemite National Park | No campsite count |

## Nearest town missing or generic (82)

| Campground | Park | Detail |
|---|---|---|
| Ainsworth (`or-ainsworth-state-park`) | Ainsworth State Park | No nearest town |
| Alfred A. Loeb (`or-alfred-a-loeb-state-park`) | Alfred A. Loeb State Park | No nearest town |
| Bates (`or-bates-state-park`) | Bates State Park | No nearest town |
| Beachside (`or-beachside-state-recreation-site`) | Beachside State Recreation Site | No nearest town |
| Beverly Beach (`or-beverly-beach-state-park`) | Beverly Beach State Park | No nearest town |
| Bullards Beach (`or-bullards-beach-state-park`) | Bullards Beach State Park | No nearest town |
| Cape Blanco (`or-cape-blanco-state-park`) | Cape Blanco State Park | No nearest town |
| Cape Lookout (`or-cape-lookout-state-park`) | Cape Lookout State Park | No nearest town |
| Carl G. Washburne Memorial (`or-carl-g-washburne-memorial-state-park`) | Carl G. Washburne Memorial State Park | No nearest town |
| Catherine Creek (`or-catherine-creek-state-park`) | Catherine Creek State Park | No nearest town |
| Champoeg (`or-champoeg-state-heritage-area`) | Champoeg State Heritage Area | No nearest town |
| Clyde Holliday (`or-clyde-holliday-state-recreation-site`) | Clyde Holliday State Recreation Site | No nearest town |
| Collier Memorial (`or-collier-memorial-state-park`) | Collier Memorial State Park | No nearest town |
| Cottonwood Canyon (`or-cottonwood-canyon-state-park`) | Cottonwood Canyon State Park | No nearest town |
| Deschutes River (`or-deschutes-river-state-recreation-area`) | Deschutes River State Recreation Area | No nearest town |
| Detroit Lake (`or-detroit-lake-state-recreation-area`) | Detroit Lake State Recreation Area | No nearest town |
| Devil's Lake (`or-devil-s-lake-state-recreation-area`) | Devil's Lake State Recreation Area | No nearest town |
| Emigrant Springs (`or-emigrant-springs-state-heritage-area`) | Emigrant Springs State Heritage Area | No nearest town |
| Fall Creek (`or-fall-creek-state-recreation-area`) | Fall Creek State Recreation Area | No nearest town |
| Farewell Bend (`or-farewell-bend-state-recreation-area`) | Farewell Bend State Recreation Area | No nearest town |
| Fort Stevens (`or-fort-stevens-state-park`) | Fort Stevens State Park | No nearest town |
| Goose Lake (`or-goose-lake-state-recreation-area`) | Goose Lake State Recreation Area | No nearest town |
| Government Island (`or-government-island-state-recreation-area`) | Government Island State Recreation Area | No nearest town |
| Harris Beach (`or-harris-beach-state-park`) | Harris Beach State Park | No nearest town |
| Hilgard Junction (`or-hilgard-junction-state-park`) | Hilgard Junction State Park | No nearest town |
| Humbug Mountain (`or-humbug-mountain-state-park`) | Humbug Mountain State Park | No nearest town |
| Jackson F. Kimball (`or-jackson-f-kimball-state-recreation-site`) | Jackson F. Kimball State Recreation Site | No nearest town |
| Jessie M. Honeyman Memorial (`or-jessie-m-honeyman-memorial-state-park`) | Jessie M. Honeyman Memorial State Park | No nearest town |
| L.L. Stub Stewart (`or-l-l-stub-stewart-state-park`) | L.L. Stub Stewart State Park | No nearest town |
| Lake Owyhee (`or-lake-owyhee-state-park`) | Lake Owyhee State Park | No nearest town |
| LaPine (`or-lapine-state-park`) | LaPine State Park | No nearest town |
| Memaloose (`or-memaloose-state-park`) | Memaloose State Park | No nearest town |
| Milo McIver (`or-milo-mciver-state-park`) | Milo McIver State Park | No nearest town |
| Minam (`or-minam-state-recreation-area`) | Minam State Recreation Area | No nearest town |
| Nehalem Bay (`or-nehalem-bay-state-park`) | Nehalem Bay State Park | No nearest town |
| Jasper Point (`or-jasper-point-campground`) | Prineville Reservoir State Park | No nearest town |
| Prineville Reservoir (`or-prineville-reservoir-state-park`) | Prineville Reservoir State Park | No nearest town |
| Red Bridge (`or-red-bridge-state-wayside`) | Red Bridge State Wayside | No nearest town |
| Buckeye Flat (`nps-sequoia-kings-canyon-national-parks-buckeye-flat`) | Sequoia & Kings Canyon National Parks | Nearest town is a park name: Sequoia National Park |
| Cedar Grove Stock Campsite (`rg-10386715`) | Sequoia & Kings Canyon National Parks | Nearest town is a park name: Sequoia National Park |
| Lodgepole (`seki-lodgepole`) | Sequoia & Kings Canyon National Parks | Nearest town is a park name: Sequoia National Park |
| South Fork (`nps-sequoia-kings-canyon-national-parks-south-fork`) | Sequoia & Kings Canyon National Parks | Nearest town is a park name: Sequoia National Park |
| Wolverton Stock Campsites (`rg-10124953`) | Sequoia & Kings Canyon National Parks | Nearest town is a park name: Sequoia National Park |
| Big Meadow (`rg-256932`) | Sequoia National Forest | Nearest town is a park name: Sequoia National Park |
| Big Meadows Cabin (`rg-234458`) | Sequoia National Forest | Nearest town is a park name: Sequoia National Park |
| Stony Creek Sequoia (`rg-232785`) | Sequoia National Forest | Nearest town is a park name: Sequoia National Park |
| Upper Stony Creek (`rg-234672`) | Sequoia National Forest | Nearest town is a park name: Sequoia National Park |
| Silver Falls (`or-silver-falls-state-park`) | Silver Falls State Park | No nearest town |
| Smith Rock (`or-smith-rock-state-park`) | Smith Rock State Park | No nearest town |
| South Beach (`or-south-beach-state-park`) | South Beach State Park | No nearest town |
| Horseshoe Road Recreation Area (`rg-10048998`) | Stanislaus River Parks (Army Corps) | No nearest town |
| McHenry Avenue Recreation Area (`rg-10029004`) | Stanislaus River Parks (Army Corps) | No nearest town |
| Valley Oak Recreation Area (`rg-10029012`) | Stanislaus River Parks (Army Corps) | No nearest town |
| Succor Creek (`or-succor-creek-state-natural-area`) | Succor Creek State Natural Area | No nearest town |
| Sunset Bay (`or-sunset-bay-state-park`) | Sunset Bay State Park | No nearest town |
| The Cove Palisades (`or-the-cove-palisades-state-park`) | The Cove Palisades State Park | No nearest town |
| Tumalo (`or-tumalo-state-park`) | Tumalo State Park | No nearest town |
| Ukiah-Dale Forest (`or-ukiah-dale-forest-state-scenic-corridor`) | Ukiah-Dale Forest State Scenic Corridor | No nearest town |
| Umpqua Lighthouse (`or-umpqua-lighthouse-state-park`) | Umpqua Lighthouse State Park | No nearest town |
| Unity Lake (`or-unity-lake-state-recreation-site`) | Unity Lake State Recreation Site | No nearest town |
| Valley of the Rogue (`or-valley-of-the-rogue-state-park`) | Valley of the Rogue State Park | No nearest town |
| Viento (`or-viento-state-park`) | Viento State Park | No nearest town |
| Wallowa Falls Campground (`or-wallowa-falls-campground`) | Wallowa Falls Campground (Oregon State Parks) | No nearest town |
| Wallowa Lake (`or-wallowa-lake-state-park`) | Wallowa Lake State Park | No nearest town |
| Willamette Mission (`or-willamette-mission-state-park`) | Willamette Mission State Park | No nearest town |
| William M. Tugman (`or-william-m-tugman-state-park`) | William M. Tugman State Park | No nearest town |
| Bridalveil Creek (`nps-yosemite-national-park-bridalveil-creek`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Bridalveil Creek Horse Campsites (`rg-10390880`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Camp 4 (walk-in) (`yose-camp4`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Crane Flat (`nps-yosemite-national-park-crane-flat`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Hodgdon Meadow (`yose-hodgdon`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Lower Pines (`yose-lower-pines`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| North Pines (`yose-north-pines`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Porcupine Flat (`nps-yosemite-national-park-porcupine-flat`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Tamarack Flat (`nps-yosemite-national-park-white-tamarack-flat`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Tuolumne Horse Campsites (`rg-10346420`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Tuolumne Meadows (`yose-tuolumne`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Upper Pines (`yose-upper-pines`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Wawona (`yose-wawona`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Wawona Horse Campsites (`rg-10220609`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| White Wolf (`nps-yosemite-national-park-white-wolf`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |
| Yosemite Creek (`nps-yosemite-national-park-yosemite-creek`) | Yosemite National Park | Nearest town is a park name: Yosemite National Park |


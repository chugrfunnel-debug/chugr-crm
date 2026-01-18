import { google } from 'googleapis';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SHEETS_CONFIG = {
  Profiles: ['id', 'storeName', 'storeType', 'poc', 'phone', 'email', 'address', 'city', 'state', 'lat', 'lng', 'status', 'totalUnitsSold', 'lastContactDate', 'createdAt', 'googlePlaceId', 'notes', 'contractUrl'],
  Reachouts: ['id', 'profileId', 'date', 'method', 'poc', 'phone', 'email', 'notes', 'followUpDate', 'followUpContext', 'status', 'createdAt'],
  Sales: ['id', 'profileId', 'units', 'pricePerUnit', 'totalAmount', 'dealType', 'saleDate', 'deliveryDate', 'deliveryMethod', 'deliveryStatus', 'notes', 'createdAt'],
  Colleges: ['id', 'name', 'city', 'state', 'lat', 'lng', 'studentCount', 'type']
};

// US COLLEGES WITH 5,000+ STUDENTS LIVING ON CAMPUS - studentCount = residential students
const US_COLLEGES = [
  // MEGA (10K+)
  {n:'Michigan State University',c:'East Lansing',s:'MI',la:'42.7018',lo:'-84.4822',ct:'16000',t:'public'},
  {n:'Liberty University',c:'Lynchburg',s:'VA',la:'37.3526',lo:'-79.1791',ct:'16000',t:'private'},
  {n:'Arizona State University',c:'Tempe',s:'AZ',la:'33.4242',lo:'-111.9281',ct:'15000',t:'public'},
  {n:'Penn State University',c:'University Park',s:'PA',la:'40.7982',lo:'-77.8599',ct:'14000',t:'public'},
  {n:'Ohio State University',c:'Columbus',s:'OH',la:'39.9995',lo:'-83.0145',ct:'14000',t:'public'},
  {n:'Purdue University',c:'West Lafayette',s:'IN',la:'40.4237',lo:'-86.9212',ct:'14000',t:'public'},
  {n:'UMass Amherst',c:'Amherst',s:'MA',la:'42.3868',lo:'-72.5301',ct:'13500',t:'public'},
  {n:'Texas A&M University',c:'College Station',s:'TX',la:'30.6187',lo:'-96.3365',ct:'13000',t:'public'},
  {n:'University of Illinois Urbana-Champaign',c:'Champaign',s:'IL',la:'40.1020',lo:'-88.2272',ct:'13000',t:'public'},
  {n:'University of Michigan',c:'Ann Arbor',s:'MI',la:'42.2780',lo:'-83.7382',ct:'12500',t:'public'},
  {n:'Indiana University',c:'Bloomington',s:'IN',la:'39.1682',lo:'-86.5186',ct:'12000',t:'public'},
  {n:'University of Alabama',c:'Tuscaloosa',s:'AL',la:'33.2140',lo:'-87.5391',ct:'12000',t:'public'},
  {n:'University of Florida',c:'Gainesville',s:'FL',la:'29.6436',lo:'-82.3549',ct:'11000',t:'public'},
  {n:'University of Georgia',c:'Athens',s:'GA',la:'33.9480',lo:'-83.3773',ct:'11000',t:'public'},
  {n:'University of Texas at Austin',c:'Austin',s:'TX',la:'30.2849',lo:'-97.7341',ct:'11000',t:'public'},
  {n:'University of South Carolina',c:'Columbia',s:'SC',la:'33.9940',lo:'-81.0277',ct:'10500',t:'public'},
  {n:'Louisiana State University',c:'Baton Rouge',s:'LA',la:'30.4133',lo:'-91.1800',ct:'10500',t:'public'},
  {n:'University of Wisconsin-Madison',c:'Madison',s:'WI',la:'43.0766',lo:'-89.4125',ct:'10000',t:'public'},
  {n:'University of Minnesota Twin Cities',c:'Minneapolis',s:'MN',la:'44.9740',lo:'-93.2277',ct:'10000',t:'public'},
  {n:'University of Kentucky',c:'Lexington',s:'KY',la:'38.0317',lo:'-84.5040',ct:'10000',t:'public'},
  // LARGE (7.5K-10K)
  {n:'Virginia Tech',c:'Blacksburg',s:'VA',la:'37.2284',lo:'-80.4234',ct:'9500',t:'public'},
  {n:'Iowa State University',c:'Ames',s:'IA',la:'42.0267',lo:'-93.6465',ct:'9500',t:'public'},
  {n:'Rutgers University',c:'New Brunswick',s:'NJ',la:'40.5008',lo:'-74.4474',ct:'9500',t:'public'},
  {n:'University of Colorado Boulder',c:'Boulder',s:'CO',la:'40.0076',lo:'-105.2659',ct:'9500',t:'public'},
  {n:'North Carolina State University',c:'Raleigh',s:'NC',la:'35.7847',lo:'-78.6821',ct:'9000',t:'public'},
  {n:'University of Maryland',c:'College Park',s:'MD',la:'38.9869',lo:'-76.9426',ct:'9000',t:'public'},
  {n:'University of Arizona',c:'Tucson',s:'AZ',la:'32.2319',lo:'-110.9501',ct:'9000',t:'public'},
  {n:'Georgia Institute of Technology',c:'Atlanta',s:'GA',la:'33.7756',lo:'-84.3963',ct:'9000',t:'public'},
  {n:'University of Tennessee',c:'Knoxville',s:'TN',la:'35.9544',lo:'-83.9295',ct:'8500',t:'public'},
  {n:'University of North Carolina Chapel Hill',c:'Chapel Hill',s:'NC',la:'35.9049',lo:'-79.0469',ct:'8500',t:'public'},
  {n:'Auburn University',c:'Auburn',s:'AL',la:'32.6030',lo:'-85.4875',ct:'8500',t:'public'},
  {n:'University of Arkansas',c:'Fayetteville',s:'AR',la:'36.0686',lo:'-94.1748',ct:'8500',t:'public'},
  {n:'Florida State University',c:'Tallahassee',s:'FL',la:'30.4418',lo:'-84.2985',ct:'8500',t:'public'},
  {n:'University of Pittsburgh',c:'Pittsburgh',s:'PA',la:'40.4443',lo:'-79.9608',ct:'8500',t:'public'},
  {n:'University of Iowa',c:'Iowa City',s:'IA',la:'41.6611',lo:'-91.5302',ct:'8000',t:'public'},
  {n:'University of Oklahoma',c:'Norman',s:'OK',la:'35.2058',lo:'-97.4457',ct:'8000',t:'public'},
  {n:'University of Missouri',c:'Columbia',s:'MO',la:'38.9404',lo:'-92.3277',ct:'8000',t:'public'},
  {n:'Oklahoma State University',c:'Stillwater',s:'OK',la:'36.1252',lo:'-97.0697',ct:'8000',t:'public'},
  {n:'Clemson University',c:'Clemson',s:'SC',la:'34.6834',lo:'-82.8374',ct:'8000',t:'public'},
  {n:'University of Central Florida',c:'Orlando',s:'FL',la:'28.6024',lo:'-81.2001',ct:'8000',t:'public'},
  {n:'University of Nebraska-Lincoln',c:'Lincoln',s:'NE',la:'40.8202',lo:'-96.7005',ct:'8000',t:'public'},
  {n:'Syracuse University',c:'Syracuse',s:'NY',la:'43.0392',lo:'-76.1351',ct:'8000',t:'private'},
  // MEDIUM-LARGE (5K-7.5K)
  {n:'University of Connecticut',c:'Storrs',s:'CT',la:'41.8077',lo:'-72.2540',ct:'7500',t:'public'},
  {n:'New York University',c:'New York',s:'NY',la:'40.7295',lo:'-73.9965',ct:'7500',t:'private'},
  {n:'Boston University',c:'Boston',s:'MA',la:'42.3505',lo:'-71.1054',ct:'7500',t:'private'},
  {n:'Cornell University',c:'Ithaca',s:'NY',la:'42.4534',lo:'-76.4735',ct:'7500',t:'private'},
  {n:'Miami University',c:'Oxford',s:'OH',la:'39.5089',lo:'-84.7319',ct:'7500',t:'public'},
  {n:'West Virginia University',c:'Morgantown',s:'WV',la:'39.6350',lo:'-79.9545',ct:'7500',t:'public'},
  {n:'Temple University',c:'Philadelphia',s:'PA',la:'39.9812',lo:'-75.1496',ct:'7500',t:'public'},
  {n:'University of Kansas',c:'Lawrence',s:'KS',la:'38.9543',lo:'-95.2558',ct:'7500',t:'public'},
  {n:'Kansas State University',c:'Manhattan',s:'KS',la:'39.1836',lo:'-96.5717',ct:'7500',t:'public'},
  {n:'University of Virginia',c:'Charlottesville',s:'VA',la:'38.0336',lo:'-78.5080',ct:'7000',t:'public'},
  {n:'University of Southern California',c:'Los Angeles',s:'CA',la:'34.0224',lo:'-118.2851',ct:'7000',t:'private'},
  {n:'Northeastern University',c:'Boston',s:'MA',la:'42.3398',lo:'-71.0892',ct:'7000',t:'private'},
  {n:'University of Washington',c:'Seattle',s:'WA',la:'47.6553',lo:'-122.3035',ct:'7000',t:'public'},
  {n:'UCLA',c:'Los Angeles',s:'CA',la:'34.0689',lo:'-118.4452',ct:'7000',t:'public'},
  {n:'Texas Tech University',c:'Lubbock',s:'TX',la:'33.5843',lo:'-101.8783',ct:'7000',t:'public'},
  {n:'University of Mississippi',c:'Oxford',s:'MS',la:'34.3647',lo:'-89.5386',ct:'7000',t:'public'},
  {n:'Washington State University',c:'Pullman',s:'WA',la:'46.7319',lo:'-117.1542',ct:'7000',t:'public'},
  {n:'James Madison University',c:'Harrisonburg',s:'VA',la:'38.4362',lo:'-78.8695',ct:'7000',t:'public'},
  {n:'SUNY Binghamton',c:'Binghamton',s:'NY',la:'42.0894',lo:'-75.9676',ct:'7000',t:'public'},
  {n:'University of Delaware',c:'Newark',s:'DE',la:'39.6780',lo:'-75.7506',ct:'6500',t:'public'},
  {n:'Appalachian State University',c:'Boone',s:'NC',la:'36.2137',lo:'-81.6746',ct:'6500',t:'public'},
  {n:'University at Buffalo',c:'Buffalo',s:'NY',la:'43.0008',lo:'-78.7890',ct:'6500',t:'public'},
  {n:'Cal Poly San Luis Obispo',c:'San Luis Obispo',s:'CA',la:'35.3050',lo:'-120.6625',ct:'6500',t:'public'},
  {n:'Colorado State University',c:'Fort Collins',s:'CO',la:'40.5734',lo:'-105.0865',ct:'6500',t:'public'},
  {n:'Baylor University',c:'Waco',s:'TX',la:'31.5489',lo:'-97.1131',ct:'6500',t:'private'},
  {n:'Texas State University',c:'San Marcos',s:'TX',la:'29.8880',lo:'-97.9384',ct:'6500',t:'public'},
  {n:'Mississippi State University',c:'Starkville',s:'MS',la:'33.4552',lo:'-88.7898',ct:'6500',t:'public'},
  {n:'Ohio University',c:'Athens',s:'OH',la:'39.3245',lo:'-82.1013',ct:'6500',t:'public'},
  {n:'University of New Hampshire',c:'Durham',s:'NH',la:'43.1348',lo:'-70.9358',ct:'6500',t:'public'},
  {n:'Duke University',c:'Durham',s:'NC',la:'36.0014',lo:'-78.9382',ct:'6500',t:'private'},
  {n:'University of Notre Dame',c:'Notre Dame',s:'IN',la:'41.7056',lo:'-86.2353',ct:'6500',t:'private'},
  {n:'Northwestern University',c:'Evanston',s:'IL',la:'42.0565',lo:'-87.6753',ct:'6500',t:'private'},
  {n:'Harvard University',c:'Cambridge',s:'MA',la:'42.3770',lo:'-71.1167',ct:'6500',t:'private'},
  {n:'UC San Diego',c:'La Jolla',s:'CA',la:'32.8801',lo:'-117.2340',ct:'6500',t:'public'},
  {n:'Stony Brook University',c:'Stony Brook',s:'NY',la:'40.9126',lo:'-73.1234',ct:'6000',t:'public'},
  {n:'University of Oregon',c:'Eugene',s:'OR',la:'44.0448',lo:'-123.0726',ct:'6000',t:'public'},
  {n:'Oregon State University',c:'Corvallis',s:'OR',la:'44.5638',lo:'-123.2794',ct:'6000',t:'public'},
  {n:'UC Davis',c:'Davis',s:'CA',la:'38.5382',lo:'-121.7617',ct:'6000',t:'public'},
  {n:'UC Santa Barbara',c:'Santa Barbara',s:'CA',la:'34.4140',lo:'-119.8489',ct:'6000',t:'public'},
  {n:'UC Irvine',c:'Irvine',s:'CA',la:'33.6405',lo:'-117.8443',ct:'6000',t:'public'},
  {n:'UC Berkeley',c:'Berkeley',s:'CA',la:'37.8719',lo:'-122.2585',ct:'6000',t:'public'},
  {n:'Brigham Young University',c:'Provo',s:'UT',la:'40.2519',lo:'-111.6493',ct:'6000',t:'private'},
  {n:'University of North Texas',c:'Denton',s:'TX',la:'33.2107',lo:'-97.1474',ct:'6000',t:'public'},
  {n:'University of Cincinnati',c:'Cincinnati',s:'OH',la:'39.1329',lo:'-84.5150',ct:'6000',t:'public'},
  {n:'University of South Florida',c:'Tampa',s:'FL',la:'28.0587',lo:'-82.4139',ct:'6000',t:'public'},
  {n:'Ball State University',c:'Muncie',s:'IN',la:'40.2012',lo:'-85.4089',ct:'6000',t:'public'},
  {n:'East Carolina University',c:'Greenville',s:'NC',la:'35.6066',lo:'-77.3665',ct:'6000',t:'public'},
  {n:'Georgia Southern University',c:'Statesboro',s:'GA',la:'32.4201',lo:'-81.7833',ct:'6000',t:'public'},
  {n:'Columbia University',c:'New York',s:'NY',la:'40.8075',lo:'-73.9626',ct:'6000',t:'private'},
  {n:'Yale University',c:'New Haven',s:'CT',la:'41.3163',lo:'-72.9223',ct:'6000',t:'private'},
  {n:'Vanderbilt University',c:'Nashville',s:'TN',la:'36.1447',lo:'-86.8027',ct:'6000',t:'private'},
  {n:'Stanford University',c:'Stanford',s:'CA',la:'37.4275',lo:'-122.1697',ct:'6000',t:'private'},
  {n:'University of Pennsylvania',c:'Philadelphia',s:'PA',la:'39.9522',lo:'-75.1932',ct:'6000',t:'private'},
  {n:'Boston College',c:'Chestnut Hill',s:'MA',la:'42.3355',lo:'-71.1685',ct:'6000',t:'private'},
  {n:'Towson University',c:'Towson',s:'MD',la:'39.3943',lo:'-76.6101',ct:'5500',t:'public'},
  {n:'SUNY Albany',c:'Albany',s:'NY',la:'42.6866',lo:'-73.8227',ct:'5500',t:'public'},
  {n:'University of Rhode Island',c:'Kingston',s:'RI',la:'41.4804',lo:'-71.5264',ct:'5500',t:'public'},
  {n:'University of Louisville',c:'Louisville',s:'KY',la:'38.2126',lo:'-85.7585',ct:'5500',t:'public'},
  {n:'Kent State University',c:'Kent',s:'OH',la:'41.1489',lo:'-81.3433',ct:'5500',t:'public'},
  {n:'University of Houston',c:'Houston',s:'TX',la:'29.7199',lo:'-95.3422',ct:'5500',t:'public'},
  {n:'Southern Methodist University',c:'Dallas',s:'TX',la:'32.8412',lo:'-96.7853',ct:'5500',t:'private'},
  {n:'Texas Christian University',c:'Fort Worth',s:'TX',la:'32.7096',lo:'-97.3631',ct:'5500',t:'private'},
  {n:'Western Michigan University',c:'Kalamazoo',s:'MI',la:'42.2826',lo:'-85.6104',ct:'5500',t:'public'},
  {n:'Central Michigan University',c:'Mount Pleasant',s:'MI',la:'43.5905',lo:'-84.7689',ct:'5500',t:'public'},
  {n:'Grand Valley State University',c:'Allendale',s:'MI',la:'42.9637',lo:'-85.8886',ct:'5500',t:'public'},
  {n:'University of Miami',c:'Coral Gables',s:'FL',la:'25.7145',lo:'-80.2792',ct:'5500',t:'private'},
  {n:'Georgia State University',c:'Atlanta',s:'GA',la:'33.7530',lo:'-84.3853',ct:'5500',t:'public'},
  {n:'UNC Charlotte',c:'Charlotte',s:'NC',la:'35.3074',lo:'-80.7282',ct:'5500',t:'public'},
  {n:'Missouri State University',c:'Springfield',s:'MO',la:'37.2059',lo:'-93.2850',ct:'5500',t:'public'},
  {n:'South Dakota State University',c:'Brookings',s:'SD',la:'44.3201',lo:'-96.7846',ct:'5500',t:'public'},
  {n:'North Dakota State University',c:'Fargo',s:'ND',la:'46.8972',lo:'-96.8003',ct:'5500',t:'public'},
  {n:'Boise State University',c:'Boise',s:'ID',la:'43.6036',lo:'-116.2025',ct:'5500',t:'public'},
  {n:'Western Washington University',c:'Bellingham',s:'WA',la:'48.7336',lo:'-122.4876',ct:'5500',t:'public'},
  {n:'MIT',c:'Cambridge',s:'MA',la:'42.3601',lo:'-71.0942',ct:'5500',t:'private'},
  {n:'UMass Lowell',c:'Lowell',s:'MA',la:'42.6543',lo:'-71.3257',ct:'5500',t:'public'},
  {n:'Princeton University',c:'Princeton',s:'NJ',la:'40.3431',lo:'-74.6551',ct:'5500',t:'private'},
  {n:'Carnegie Mellon University',c:'Pittsburgh',s:'PA',la:'40.4433',lo:'-79.9436',ct:'5500',t:'private'},
  {n:'Georgetown University',c:'Washington',s:'DC',la:'38.9076',lo:'-77.0723',ct:'5500',t:'private'},
  {n:'Emory University',c:'Atlanta',s:'GA',la:'33.7925',lo:'-84.3233',ct:'5500',t:'private'},
  {n:'University of Chicago',c:'Chicago',s:'IL',la:'41.7886',lo:'-87.5987',ct:'5500',t:'private'},
  {n:'Washington University in St. Louis',c:'St. Louis',s:'MO',la:'38.6488',lo:'-90.3108',ct:'5500',t:'private'},
  {n:'Drexel University',c:'Philadelphia',s:'PA',la:'39.9566',lo:'-75.1899',ct:'5500',t:'private'},
  {n:'UC Santa Cruz',c:'Santa Cruz',s:'CA',la:'36.9914',lo:'-122.0609',ct:'5500',t:'public'},
  {n:'UC Riverside',c:'Riverside',s:'CA',la:'33.9737',lo:'-117.3281',ct:'5500',t:'public'},
  {n:'San Diego State University',c:'San Diego',s:'CA',la:'32.7757',lo:'-117.0719',ct:'5500',t:'public'},
  {n:'Western Kentucky University',c:'Bowling Green',s:'KY',la:'36.9847',lo:'-86.4547',ct:'5500',t:'public'},
  {n:'Middle Tennessee State University',c:'Murfreesboro',s:'TN',la:'35.8492',lo:'-86.3671',ct:'5500',t:'public'},
  {n:'University of Utah',c:'Salt Lake City',s:'UT',la:'40.7649',lo:'-111.8421',ct:'5500',t:'public'},
  // 5000
  {n:'University of Vermont',c:'Burlington',s:'VT',la:'44.4780',lo:'-73.1965',ct:'5000',t:'public'},
  {n:'University of Maine',c:'Orono',s:'ME',la:'44.9012',lo:'-68.6719',ct:'5000',t:'public'},
  {n:'University of Maryland Baltimore County',c:'Baltimore',s:'MD',la:'39.2551',lo:'-76.7133',ct:'5000',t:'public'},
  {n:'Old Dominion University',c:'Norfolk',s:'VA',la:'36.8857',lo:'-76.3055',ct:'5000',t:'public'},
  {n:'Virginia Commonwealth University',c:'Richmond',s:'VA',la:'37.5485',lo:'-77.4533',ct:'5000',t:'public'},
  {n:'George Mason University',c:'Fairfax',s:'VA',la:'38.8316',lo:'-77.3089',ct:'5000',t:'public'},
  {n:'UNC Wilmington',c:'Wilmington',s:'NC',la:'34.2274',lo:'-77.8749',ct:'5000',t:'public'},
  {n:'Coastal Carolina University',c:'Conway',s:'SC',la:'33.7949',lo:'-79.0189',ct:'5000',t:'public'},
  {n:'College of Charleston',c:'Charleston',s:'SC',la:'32.7834',lo:'-79.9367',ct:'5000',t:'public'},
  {n:'University of South Alabama',c:'Mobile',s:'AL',la:'30.6963',lo:'-88.1783',ct:'5000',t:'public'},
  {n:'Troy University',c:'Troy',s:'AL',la:'31.7968',lo:'-85.9681',ct:'5000',t:'public'},
  {n:'University of North Florida',c:'Jacksonville',s:'FL',la:'30.2718',lo:'-81.5100',ct:'5000',t:'public'},
  {n:'Florida Atlantic University',c:'Boca Raton',s:'FL',la:'26.3706',lo:'-80.1018',ct:'5000',t:'public'},
  {n:'Florida Gulf Coast University',c:'Fort Myers',s:'FL',la:'26.4653',lo:'-81.7710',ct:'5000',t:'public'},
  {n:'Florida International University',c:'Miami',s:'FL',la:'25.7563',lo:'-80.3740',ct:'5000',t:'public'},
  {n:'Valdosta State University',c:'Valdosta',s:'GA',la:'30.8485',lo:'-83.2854',ct:'5000',t:'public'},
  {n:'Kennesaw State University',c:'Kennesaw',s:'GA',la:'34.0380',lo:'-84.5815',ct:'5000',t:'public'},
  {n:'Mercer University',c:'Macon',s:'GA',la:'32.8265',lo:'-83.6490',ct:'5000',t:'private'},
  {n:'East Tennessee State University',c:'Johnson City',s:'TN',la:'36.3050',lo:'-82.3659',ct:'5000',t:'public'},
  {n:'University of Memphis',c:'Memphis',s:'TN',la:'35.1183',lo:'-89.9370',ct:'5000',t:'public'},
  {n:'Eastern Kentucky University',c:'Richmond',s:'KY',la:'37.7317',lo:'-84.2991',ct:'5000',t:'public'},
  {n:'Northern Kentucky University',c:'Highland Heights',s:'KY',la:'39.0299',lo:'-84.4632',ct:'5000',t:'public'},
  {n:'Marshall University',c:'Huntington',s:'WV',la:'38.4246',lo:'-82.4260',ct:'5000',t:'public'},
  {n:'Bowling Green State University',c:'Bowling Green',s:'OH',la:'41.3784',lo:'-83.6498',ct:'5000',t:'public'},
  {n:'Wright State University',c:'Dayton',s:'OH',la:'39.7832',lo:'-84.0610',ct:'5000',t:'public'},
  {n:'University of Akron',c:'Akron',s:'OH',la:'41.0768',lo:'-81.5108',ct:'5000',t:'public'},
  {n:'University of Toledo',c:'Toledo',s:'OH',la:'41.6575',lo:'-83.6129',ct:'5000',t:'public'},
  {n:'Indiana State University',c:'Terre Haute',s:'IN',la:'39.4684',lo:'-87.4091',ct:'5000',t:'public'},
  {n:'Butler University',c:'Indianapolis',s:'IN',la:'39.8407',lo:'-86.1691',ct:'5000',t:'private'},
  {n:'University of Evansville',c:'Evansville',s:'IN',la:'37.9711',lo:'-87.5308',ct:'5000',t:'private'},
  {n:'Saint Louis University',c:'St. Louis',s:'MO',la:'38.6368',lo:'-90.2340',ct:'5000',t:'private'},
  {n:'Creighton University',c:'Omaha',s:'NE',la:'41.2655',lo:'-96.0013',ct:'5000',t:'private'},
  {n:'University of Nebraska Omaha',c:'Omaha',s:'NE',la:'41.2583',lo:'-96.0103',ct:'5000',t:'public'},
  {n:'University of South Dakota',c:'Vermillion',s:'SD',la:'42.7868',lo:'-96.9270',ct:'5000',t:'public'},
  {n:'University of North Dakota',c:'Grand Forks',s:'ND',la:'47.9215',lo:'-97.0784',ct:'5000',t:'public'},
  {n:'Montana State University',c:'Bozeman',s:'MT',la:'45.6671',lo:'-111.0497',ct:'5000',t:'public'},
  {n:'University of Montana',c:'Missoula',s:'MT',la:'46.8622',lo:'-113.9858',ct:'5000',t:'public'},
  {n:'University of Idaho',c:'Moscow',s:'ID',la:'46.7262',lo:'-117.0155',ct:'5000',t:'public'},
  {n:'University of Wyoming',c:'Laramie',s:'WY',la:'41.3149',lo:'-105.5666',ct:'5000',t:'public'},
  {n:'Eastern Washington University',c:'Cheney',s:'WA',la:'47.4883',lo:'-117.5758',ct:'5000',t:'public'},
  {n:'Portland State University',c:'Portland',s:'OR',la:'45.5118',lo:'-122.6840',ct:'5000',t:'public'},
  {n:'University of Hawaii at Manoa',c:'Honolulu',s:'HI',la:'21.2969',lo:'-157.8171',ct:'5000',t:'public'},
  {n:'San Jose State University',c:'San Jose',s:'CA',la:'37.3352',lo:'-121.8811',ct:'5000',t:'public'},
  {n:'California State University Fullerton',c:'Fullerton',s:'CA',la:'33.8829',lo:'-117.8869',ct:'5000',t:'public'},
  {n:'California State University Long Beach',c:'Long Beach',s:'CA',la:'33.7838',lo:'-118.1141',ct:'5000',t:'public'},
  {n:'California State University Northridge',c:'Northridge',s:'CA',la:'34.2400',lo:'-118.5291',ct:'5000',t:'public'},
  {n:'Fresno State University',c:'Fresno',s:'CA',la:'36.8134',lo:'-119.7481',ct:'5000',t:'public'},
  {n:'Sacramento State University',c:'Sacramento',s:'CA',la:'38.5616',lo:'-121.4252',ct:'5000',t:'public'},
  {n:'UC Merced',c:'Merced',s:'CA',la:'37.3657',lo:'-120.4253',ct:'5000',t:'public'},
  {n:'University of Nevada Las Vegas',c:'Las Vegas',s:'NV',la:'36.1086',lo:'-115.1430',ct:'5000',t:'public'},
  {n:'University of Nevada Reno',c:'Reno',s:'NV',la:'39.5433',lo:'-119.8155',ct:'5000',t:'public'},
  {n:'University of New Mexico',c:'Albuquerque',s:'NM',la:'35.0844',lo:'-106.6189',ct:'5000',t:'public'},
  {n:'University of Denver',c:'Denver',s:'CO',la:'39.6774',lo:'-104.9619',ct:'5000',t:'private'},
  {n:'Marquette University',c:'Milwaukee',s:'WI',la:'43.0389',lo:'-87.9298',ct:'5000',t:'private'},
  {n:'University of Wisconsin-Milwaukee',c:'Milwaukee',s:'WI',la:'43.0766',lo:'-87.8817',ct:'5000',t:'public'},
  {n:'Northern Illinois University',c:'DeKalb',s:'IL',la:'41.9340',lo:'-88.7718',ct:'5000',t:'public'},
  {n:'Southern Illinois University',c:'Carbondale',s:'IL',la:'37.7173',lo:'-89.2170',ct:'5000',t:'public'},
  {n:'Eastern Michigan University',c:'Ypsilanti',s:'MI',la:'42.2506',lo:'-83.6241',ct:'5000',t:'public'},
  {n:'Tufts University',c:'Medford',s:'MA',la:'42.4085',lo:'-71.1183',ct:'5000',t:'private'},
  {n:'UMass Boston',c:'Boston',s:'MA',la:'42.3134',lo:'-71.0389',ct:'5000',t:'public'},
  {n:'UMass Dartmouth',c:'Dartmouth',s:'MA',la:'41.6289',lo:'-70.9974',ct:'5000',t:'public'},
  {n:'Worcester Polytechnic Institute',c:'Worcester',s:'MA',la:'42.2746',lo:'-71.8063',ct:'5000',t:'private'},
  {n:'Brandeis University',c:'Waltham',s:'MA',la:'42.3656',lo:'-71.2601',ct:'5000',t:'private'},
  {n:'Suffolk University',c:'Boston',s:'MA',la:'42.3588',lo:'-71.0622',ct:'5000',t:'private'},
  {n:'Emerson College',c:'Boston',s:'MA',la:'42.3522',lo:'-71.0667',ct:'5000',t:'private'},
  {n:'Berklee College of Music',c:'Boston',s:'MA',la:'42.3469',lo:'-71.0870',ct:'5000',t:'private'},
  {n:'College of the Holy Cross',c:'Worcester',s:'MA',la:'42.2387',lo:'-71.8087',ct:'5000',t:'private'},
  {n:'Bentley University',c:'Waltham',s:'MA',la:'42.3897',lo:'-71.2221',ct:'5000',t:'private'},
  {n:'Babson College',c:'Wellesley',s:'MA',la:'42.2990',lo:'-71.2657',ct:'5000',t:'private'},
  {n:'Salem State University',c:'Salem',s:'MA',la:'42.5109',lo:'-70.8967',ct:'5000',t:'public'},
  {n:'Bridgewater State University',c:'Bridgewater',s:'MA',la:'41.9904',lo:'-70.9679',ct:'5000',t:'public'},
  {n:'Framingham State University',c:'Framingham',s:'MA',la:'42.2979',lo:'-71.4367',ct:'5000',t:'public'},
  {n:'Fitchburg State University',c:'Fitchburg',s:'MA',la:'42.5834',lo:'-71.8023',ct:'5000',t:'public'},
  {n:'Westfield State University',c:'Westfield',s:'MA',la:'42.1418',lo:'-72.7557',ct:'5000',t:'public'},
  {n:'Worcester State University',c:'Worcester',s:'MA',la:'42.2588',lo:'-71.8501',ct:'5000',t:'public'},
  {n:'Brown University',c:'Providence',s:'RI',la:'41.8268',lo:'-71.4025',ct:'5000',t:'private'},
  {n:'Dartmouth College',c:'Hanover',s:'NH',la:'43.7044',lo:'-72.2887',ct:'5000',t:'private'},
  {n:'Wake Forest University',c:'Winston-Salem',s:'NC',la:'36.1336',lo:'-80.2770',ct:'5000',t:'private'},
  {n:'Rice University',c:'Houston',s:'TX',la:'29.7174',lo:'-95.4028',ct:'5000',t:'private'},
  {n:'George Washington University',c:'Washington',s:'DC',la:'38.8997',lo:'-77.0486',ct:'5000',t:'private'},
  {n:'American University',c:'Washington',s:'DC',la:'38.9365',lo:'-77.0875',ct:'5000',t:'private'},
  {n:'Howard University',c:'Washington',s:'DC',la:'38.9226',lo:'-77.0195',ct:'5000',t:'private'},
].map(c => ({name:c.n,city:c.c,state:c.s,lat:c.la,lng:c.lo,studentCount:c.ct,type:c.t}));

// No sample profiles - start with clean slate

async function initializeSheets() {
  console.log('🚀 Initializing Google Sheets with US College Data...\n');

  let credentials;
  if (process.env.GOOGLE_CREDENTIALS_JSON) {
    credentials = JSON.parse(process.env.GOOGLE_CREDENTIALS_JSON);
  } else {
    const credPath = path.resolve(__dirname, '..', process.env.GOOGLE_CREDENTIALS_PATH || './google-credentials.json');
    if (!fs.existsSync(credPath)) {
      console.error('❌ Credentials file not found! Follow the setup guide.');
      process.exit(1);
    }
    credentials = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  }

  const auth = new google.auth.GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/spreadsheets'] });
  const authClient = await auth.getClient();
  const sheets = google.sheets({ version: 'v4', auth: authClient });
  const spreadsheetId = process.env.GOOGLE_SHEETS_ID;

  if (!spreadsheetId) { console.error('❌ GOOGLE_SHEETS_ID not set'); process.exit(1); }

  console.log(`📊 Spreadsheet ID: ${spreadsheetId}\n`);

  try {
    const spreadsheet = await sheets.spreadsheets.get({ spreadsheetId });
    const existingSheets = spreadsheet.data.sheets.map(s => s.properties.title);

    for (const sheetName of Object.keys(SHEETS_CONFIG)) {
      if (!existingSheets.includes(sheetName)) {
        console.log(`➕ Creating tab: ${sheetName}`);
        await sheets.spreadsheets.batchUpdate({ spreadsheetId, resource: { requests: [{ addSheet: { properties: { title: sheetName } } }] } });
      } else {
        console.log(`✓ Tab exists: ${sheetName}`);
      }
    }

    console.log('\n📝 Setting headers...');
    for (const [sheetName, headers] of Object.entries(SHEETS_CONFIG)) {
      await sheets.spreadsheets.values.update({ spreadsheetId, range: `${sheetName}!A1`, valueInputOption: 'RAW', resource: { values: [headers] } });
    }

    console.log(`\n🎓 Loading ${US_COLLEGES.length} US colleges with 5,000+ residential students...`);
    const collegeRows = US_COLLEGES.map(c => [uuidv4(), c.name, c.city, c.state, c.lat, c.lng, c.studentCount, c.type]);
    await sheets.spreadsheets.values.clear({ spreadsheetId, range: 'Colleges!A2:H1000' });
    await sheets.spreadsheets.values.append({ spreadsheetId, range: 'Colleges!A:H', valueInputOption: 'RAW', resource: { values: collegeRows } });
    console.log(`   ✓ Added ${collegeRows.length} colleges`);

    // Clear all existing data (Profiles, Reachouts, Sales)
    console.log('\n🧹 Clearing all existing profile, reachout, and sales data...');
    await sheets.spreadsheets.values.clear({ spreadsheetId, range: 'Profiles!A2:R10000' });
    await sheets.spreadsheets.values.clear({ spreadsheetId, range: 'Reachouts!A2:L10000' });
    await sheets.spreadsheets.values.clear({ spreadsheetId, range: 'Sales!A2:L10000' });
    console.log('   ✓ All data cleared - fresh start!');

    const stateCount = US_COLLEGES.reduce((acc, c) => { acc[c.state] = (acc[c.state] || 0) + 1; return acc; }, {});
    console.log('\n📊 Colleges by state (top 15):');
    Object.entries(stateCount).sort((a, b) => b[1] - a[1]).slice(0, 15).forEach(([s, ct]) => console.log(`   ${s}: ${ct}`));
    console.log(`   Total states: ${Object.keys(stateCount).length}`);

    console.log('\n✅ Setup complete!');
    console.log(`\n🎓 ${US_COLLEGES.length} colleges loaded across ${Object.keys(stateCount).length} states`);
    console.log('\n📌 Next: Run "npm run dev" to start the app');
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    process.exit(1);
  }
}

initializeSheets();

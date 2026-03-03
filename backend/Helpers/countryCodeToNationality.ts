const countryCodeToNationality: Record<string, string> = {
    "AF": "Afghanistan",
    "AL": "Albania",
    "DZ": "Algeria",
    "AS": "American Samoa",
    "AD": "Andorra",
    "AO": "Angola",
    "AI": "Anguilla",
    "AQ": "Antarctica",
    "AG": "Antigua and Barbuda",
    "AR": "Argentina",
    "AM": "Armenia",
    "AW": "Aruba",
    "AU": "Australia",
    "AT": "Austria",
    "AZ": "Azerbaijan",
    "BS": "Bahamas",
    "BH": "Bahrain",
    "BD": "Bangladesh",
    "BB": "Barbados",
    "BY": "Belarus",
    "BE": "Belgium",
    "BZ": "Belize",
    "BJ": "Benin",
    "BM": "Bermuda",
    "BT": "Bhutan",
    "BO": "Bolivia",
    "BA": "Bosnia and Herzegovina",
    "BW": "Botswana",
    "BR": "Brazil",
    "VG": "British Virgin Islands",
    "BN": "Brunei",
    "BG": "Bulgaria",
    "BF": "Burkina Faso",
    "BI": "Burundi",
    "KH": "Cambodia",
    "CM": "Cameroon",
    "CA": "Canada",
    "CV": "Cape Verde",
    "KY": "Cayman Islands",
    "CF": "Central African Republic",
    "TD": "Chad",
    "CL": "Chile",
    "CN": "China",
    "CX": "Christmas Island",
    "CC": "Cocos Islands",
    "CO": "Colombia",
    "KM": "Comoros",
    "CK": "Cook Islands",
    "CR": "Costa Rica",
    "HR": "Croatia",
    "CU": "Cuba",
    "CW": "Curacao",
    "CY": "Cyprus",
    "CZ": "Czech Republic",
    "CD": "Democratic Republic of the Congo",
    "DK": "Denmark",
    "DJ": "Djibouti",
    "DM": "Dominica",
    "DO": "Dominican Republic",
    "TL": "East Timor",
    "EC": "Ecuador",
    "EG": "Egypt",
    "SV": "El Salvador",
    "GQ": "Equatorial Guinea",
    "ER": "Eritrea",
    "EE": "Estonia",
    "SZ": "Eswatini",
    "ET": "Ethiopia",
    "FK": "Falkland Islands",
    "FO": "Faroe Islands",
    "FJ": "Fiji",
    "FI": "Finland",
    "FR": "France",
    "PF": "French Polynesia",
    "GA": "Gabon",
    "GM": "Gambia",
    "GE": "Georgia",
    "DE": "Germany",
    "GH": "Ghana",
    "GI": "Gibraltar",
    "GR": "Greece",
    "GL": "Greenland",
    "GD": "Grenada",
    "GU": "Guam",
    "GT": "Guatemala",
    "GG": "Guernsey",
    "GN": "Guinea",
    "GW": "Guinea-Bissau",
    "GY": "Guyana",
    "HT": "Haiti",
    "HN": "Honduras",
    "HK": "Hong Kong",
    "HU": "Hungary",
    "IS": "Iceland",
    "IN": "India",
    "ID": "Indonesia",
    "IR": "Iran",
    "IQ": "Iraq",
    "IE": "Ireland",
    "IM": "Isle of Man",
    "IL": "Israel",
    "IT": "Italy",
    "CI": "Ivory Coast",
    "JM": "Jamaica",
    "JP": "Japan",
    "JE": "Jersey",
    "JO": "Jordan",
    "KZ": "Kazakhstan",
    "KE": "Kenya",
    "KI": "Kiribati",
    "XK": "Kosovo",
    "KW": "Kuwait",
    "KG": "Kyrgyzstan",
    "LA": "Laos",
    "LV": "Latvia",
    "LB": "Lebanon",
    "LS": "Lesotho",
    "LR": "Liberia",
    "LY": "Libya",
    "LI": "Liechtenstein",
    "LT": "Lithuania",
    "LU": "Luxembourg",
    "MO": "Macau",
    "MG": "Madagascar",
    "MW": "Malawi",
    "MY": "Malaysia",
    "MV": "Maldives",
    "ML": "Mali",
    "MT": "Malta",
    "MH": "Marshall Islands",
    "MR": "Mauritania",
    "MU": "Mauritius",
    "YT": "Mayotte",
    "MX": "Mexico",
    "FM": "Micronesia",
    "MD": "Moldova",
    "MC": "Monaco",
    "MN": "Mongolia",
    "ME": "Montenegro",
    "MS": "Montserrat",
    "MA": "Morocco",
    "MZ": "Mozambique",
    "MM": "Myanmar",
    "NA": "Namibia",
    "NR": "Nauru",
    "NP": "Nepal",
    "NL": "Netherlands",
    "NC": "New Caledonia",
    "NZ": "New Zealand",
    "NI": "Nicaragua",
    "NE": "Niger",
    "NG": "Nigeria",
    "NU": "Niue",
    "KP": "North Korea",
    "MK": "North Macedonia",
    "MP": "Northern Mariana Islands",
    "NO": "Norway",
    "OM": "Oman",
    "PK": "Pakistan",
    "PW": "Palau",
    "PS": "Palestine",
    "PA": "Panama",
    "PG": "Papua New Guinea",
    "PY": "Paraguay",
    "PE": "Peru",
    "PH": "Philippines",
    "PL": "Poland",
    "PT": "Portugal",
    "PR": "Puerto Rico",
    "QA": "Qatar",
    "CG": "Republic of the Congo",
    "RE": "Reunion",
    "RO": "Romania",
    "RU": "Russia",
    "RW": "Rwanda",
    "BL": "Saint Barthelemy",
    "SH": "Saint Helena",
    "KN": "Saint Kitts and Nevis",
    "LC": "Saint Lucia",
    "MF": "Saint Martin",
    "PM": "Saint Pierre and Miquelon",
    "VC": "Saint Vincent and the Grenadines",
    "WS": "Samoa",
    "SM": "San Marino",
    "ST": "Sao Tome and Principe",
    "SA": "Saudi Arabia",
    "SN": "Senegal",
    "RS": "Serbia",
    "SC": "Seychelles",
    "SL": "Sierra Leone",
    "SG": "Singapore",
    "SX": "Sint Maarten",
    "SK": "Slovakia",
    "SI": "Slovenia",
    "SB": "Solomon Islands",
    "SO": "Somalia",
    "ZA": "South Africa",
    "KR": "South Korea",
    "SS": "South Sudan",
    "ES": "Spain",
    "LK": "Sri Lanka",
    "SD": "Sudan",
    "SR": "Suriname",
    "SJ": "Svalbard and Jan Mayen",
    "SE": "Sweden",
    "CH": "Switzerland",
    "SY": "Syria",
    "TW": "Taiwan",
    "TJ": "Tajikistan",
    "TZ": "Tanzania",
    "TH": "Thailand",
    "TG": "Togo",
    "TK": "Tokelau",
    "TO": "Tonga",
    "TT": "Trinidad and Tobago",
    "TN": "Tunisia",
    "TR": "Turkey",
    "TM": "Turkmenistan",
    "TC": "Turks and Caicos Islands",
    "TV": "Tuvalu",
    "UG": "Uganda",
    "UA": "Ukraine",
    "AE": "United Arab Emirates",
    "GB": "United Kingdom",
    "US": "United States",
    "UY": "Uruguay",
    "VI": "US Virgin Islands",
    "UZ": "Uzbekistan",
    "VU": "Vanuatu",
    "VA": "Vatican City",
    "VE": "Venezuela",
    "VN": "Vietnam",
    "WF": "Wallis and Futuna",
    "EH": "Western Sahara",
    "YE": "Yemen",
    "ZM": "Zambia",
    "ZW": "Zimbabwe"
};

const countryCodeToCountry: Record<string, string> = {
    "AF": "+93",
    "AL": "+355",
    "DZ": "+213",
    "AS": "+660",
    "AD": "+376",
    "AO": "+244",
    "AI": "+660",
    "AQ": "+672",
    "AG": "+028",
    "AR": "+54",
    "AM": "+374",
    "AW": "+297",
    "AU": "+61",
    "AT": "+43",
    "AZ": "+994",
    "BS": "+044",
    "BH": "+973",
    "BD": "+880",
    "BB": "+1",
    "BY": "+375",
    "BE": "+32",
    "BZ": "+501",
    "BJ": "+229",
    "BM": "+060",
    "BT": "+975",
    "BO": "+591",
    "BA": "+387",
    "BW": "+267",
    "BR": "+55",
    "VG": "+092",
    "BN": "+673",
    "BG": "+359",
    "BF": "+226",
    "BI": "+257",
    "KH": "+855",
    "CM": "+237",
    "CA": "+124",
    "CV": "+238",
    "KY": "+136",
    "CF": "+236",
    "TD": "+235",
    "CL": "+56",
    "CN": "+86",
    "CX": "+61",
    "CC": "+61",
    "CO": "+57",
    "KM": "+269",
    "CK": "+682",
    "CR": "+506",
    "HR": "+385",
    "CU": "+53",
    "CW": "+599",
    "CY": "+357",
    "CZ": "+420",
    "CD": "+243",
    "DK": "+45",
    "DJ": "+253",
    "DM": "+212",
    "DO": "+214",
    "TL": "+670",
    "EC": "+593",
    "EG": "+20",
    "SV": "+503",
    "GQ": "+240",
    "ER": "+291",
    "EE": "+372",
    "SZ": "+268",
    "ET": "+251",
    "FK": "+500",
    "FO": "+298",
    "FJ": "+679",
    "FI": "+358",
    "FR": "+33",
    "PF": "+689",
    "GA": "+241",
    "GM": "+220",
    "GE": "+995",
    "DE": "+49",
    "GH": "+233",
    "GI": "+350",
    "GR": "+30",
    "GL": "+299",
    "GD": "+1",
    "GU": "+1",
    "GT": "+502",
    "GG": "+44",
    "GN": "+224",
    "GW": "+245",
    "GY": "+592",
    "HT": "+509",
    "HN": "+504",
    "HK": "+852",
    "HU": "+36",
    "IS": "+354",
    "IN": "+91",
    "ID": "+62",
    "IR": "+98",
    "IQ": "+964",
    "IE": "+353",
    "IM": "+44",
    "IL": "+972",
    "IT": "+39",
    "CI": "+225",
    "JM": "+1",
    "JP": "+81",
    "JE": "+44",
    "JO": "+962",
    "KZ": "+7",
    "KE": "+254",
    "KI": "+686",
    "XK": "+383",
    "KW": "+965",
    "KG": "+996",
    "LA": "+856",
    "LV": "+371",
    "LB": "+961",
    "LS": "+266",
    "LR": "+231",
    "LY": "+218",
    "LI": "+423",
    "LT": "+370",
    "LU": "+352",
    "MO": "+853",
    "MG": "+261",
    "MW": "+265",
    "MY": "+60",
    "MV": "+960",
    "ML": "+223",
    "MT": "+356",
    "MH": "+692",
    "MR": "+222",
    "MU": "+230",
    "YT": "+262",
    "MX": "+52",
    "FM": "+691",
    "MD": "+373",
    "MC": "+377",
    "MN": "+976",
    "ME": "+382",
    "MS": "+1",
    "MA": "+212",
    "MZ": "+258",
    "MM": "+95",
    "NA": "+264",
    "NR": "+674",
    "NP": "+977",
    "NL": "+31",
    "NC": "+687",
    "NZ": "+64",
    "NI": "+505",
    "NE": "+227",
    "NG": "+234",
    "NU": "+683",
    "KP": "+850",
    "MK": "+389",
    "MP": "+1",
    "NO": "+47",
    "OM": "+968",
    "PK": "+92",
    "PW": "+680",
    "PS": "+970",
    "PA": "+507",
    "PG": "+675",
    "PY": "+595",
    "PE": "+51",
    "PH": "+63",
    "PL": "+48",
    "PT": "+351",
    "PR": "+1",
    "QA": "+974",
    "CG": "+242",
    "RE": "+262",
    "RO": "+40",
    "RU": "+7",
    "RW": "+250",
    "BL": "+590",
    "SH": "+290",
    "KN": "+1",
    "LC": "+1",
    "MF": "+590",
    "PM": "+508",
    "VC": "+1",
    "WS": "+685",
    "SM": "+378",
    "ST": "+239",
    "SA": "+966",
    "SN": "+221",
    "RS": "+381",
    "SC": "+248",
    "SL": "+232",
    "SG": "+65",
    "SX": "+1",
    "SK": "+421",
    "SI": "+386",
    "SB": "+677",
    "SO": "+252",
    "ZA": "+27",
    "KR": "+82",
    "SS": "+211",
    "ES": "+34",
    "LK": "+94",
    "SD": "+249",
    "SR": "+597",
    "SJ": "+47",
    "SE": "+46",
    "CH": "+41",
    "SY": "+963",
    "TW": "+886",
    "TJ": "+992",
    "TZ": "+255",
    "TH": "+66",
    "TG": "+228",
    "TK": "+690",
    "TO": "+676",
    "TT": "+1",
    "TN": "+216",
    "TR": "+90",
    "TM": "+993",
    "TC": "+1",
    "TV": "+688",
    "UG": "+256",
    "UA": "+380",
    "AE": "+971",
    "UK": "+44",
    "US": "+1",
    "UY": "+598",
    "VI": "+1",
    "UZ": "+998",
    "VU": "+678",
    "VA": "+379",
    "VE": "+58",
    "VN": "+84",
    "WF": "+681",
    "EH": "+212",
    "YE": "+967",
    "ZM": "+260",
    "ZW": "+263",
    "GB": "+826"
};

const countryList = [
    {
      "name": "Afghanistan",
      "alpha2": "AF",
      "alpha3": "AFG",
      "numeric": "004"
    },
    {
      "name": "Albania",
      "alpha2": "AL",
      "alpha3": "ALB",
      "numeric": "008"
    },
    {
      "name": "Algeria",
      "alpha2": "DZ",
      "alpha3": "DZA",
      "numeric": "012"
    },
    {
      "name": "American Samoa",
      "alpha2": "AS",
      "alpha3": "ASM",
      "numeric": "016"
    },
    {
      "name": "Andorra",
      "alpha2": "AD",
      "alpha3": "AND",
      "numeric": "020"
    },
    {
      "name": "Angola",
      "alpha2": "AO",
      "alpha3": "AGO",
      "numeric": "024"
    },
    {
      "name": "Anguilla",
      "alpha2": "AI",
      "alpha3": "AIA",
      "numeric": "660"
    },
    {
      "name": "Antarctica",
      "alpha2": "AQ",
      "alpha3": "ATA",
      "numeric": "010"
    },
    {
      "name": "Antigua and Barbuda",
      "alpha2": "AG",
      "alpha3": "ATG",
      "numeric": "028"
    },
    {
      "name": "Argentina",
      "alpha2": "AR",
      "alpha3": "ARG",
      "numeric": "032"
    },
    {
      "name": "Armenia",
      "alpha2": "AM",
      "alpha3": "ARM",
      "numeric": "051"
    },
    {
      "name": "Aruba",
      "alpha2": "AW",
      "alpha3": "ABW",
      "numeric": "533"
    },
    {
      "name": "Australia",
      "alpha2": "AU",
      "alpha3": "AUS",
      "numeric": "036"
    },
    {
      "name": "Austria",
      "alpha2": "AT",
      "alpha3": "AUT",
      "numeric": "040"
    },
    {
      "name": "Azerbaijan",
      "alpha2": "AZ",
      "alpha3": "AZE",
      "numeric": "031"
    },
    {
      "name": "Bahamas (the)",
      "alpha2": "BS",
      "alpha3": "BHS",
      "numeric": "044"
    },
    {
      "name": "Bahrain",
      "alpha2": "BH",
      "alpha3": "BHR",
      "numeric": "048"
    },
    {
      "name": "Bangladesh",
      "alpha2": "BD",
      "alpha3": "BGD",
      "numeric": "050"
    },
    {
      "name": "Barbados",
      "alpha2": "BB",
      "alpha3": "BRB",
      "numeric": "052"
    },
    {
      "name": "Belarus",
      "alpha2": "BY",
      "alpha3": "BLR",
      "numeric": "112"
    },
    {
      "name": "Belgium",
      "alpha2": "BE",
      "alpha3": "BEL",
      "numeric": "056"
    },
    {
      "name": "Belize",
      "alpha2": "BZ",
      "alpha3": "BLZ",
      "numeric": "084"
    },
    {
      "name": "Benin",
      "alpha2": "BJ",
      "alpha3": "BEN",
      "numeric": "204"
    },
    {
      "name": "Bermuda",
      "alpha2": "BM",
      "alpha3": "BMU",
      "numeric": "060"
    },
    {
      "name": "Bhutan",
      "alpha2": "BT",
      "alpha3": "BTN",
      "numeric": "064"
    },
    {
      "name": "Bolivia (Plurinational State of)",
      "alpha2": "BO",
      "alpha3": "BOL",
      "numeric": "068"
    },
    {
      "name": "Bonaire, Sint Eustatius and Saba",
      "alpha2": "BQ",
      "alpha3": "BES",
      "numeric": "535"
    },
    {
      "name": "Bosnia and Herzegovina",
      "alpha2": "BA",
      "alpha3": "BIH",
      "numeric": "070"
    },
    {
      "name": "Botswana",
      "alpha2": "BW",
      "alpha3": "BWA",
      "numeric": "072"
    },
    {
      "name": "Bouvet Island",
      "alpha2": "BV",
      "alpha3": "BVT",
      "numeric": "074"
    },
    {
      "name": "Brazil",
      "alpha2": "BR",
      "alpha3": "BRA",
      "numeric": "076"
    },
    {
      "name": "British Indian Ocean Territory (the)",
      "alpha2": "IO",
      "alpha3": "IOT",
      "numeric": "086"
    },
    {
      "name": "Brunei Darussalam",
      "alpha2": "BN",
      "alpha3": "BRN",
      "numeric": "096"
    },
    {
      "name": "Bulgaria",
      "alpha2": "BG",
      "alpha3": "BGR",
      "numeric": "100"
    },
    {
      "name": "Burkina Faso",
      "alpha2": "BF",
      "alpha3": "BFA",
      "numeric": "854"
    },
    {
      "name": "Burundi",
      "alpha2": "BI",
      "alpha3": "BDI",
      "numeric": "108"
    },
    {
      "name": "Cabo Verde",
      "alpha2": "CV",
      "alpha3": "CPV",
      "numeric": "132"
    },
    {
      "name": "Cambodia",
      "alpha2": "KH",
      "alpha3": "KHM",
      "numeric": "116"
    },
    {
      "name": "Cameroon",
      "alpha2": "CM",
      "alpha3": "CMR",
      "numeric": "120"
    },
    {
      "name": "Canada",
      "alpha2": "CA",
      "alpha3": "CAN",
      "numeric": "124"
    },
    {
      "name": "Cayman Islands (the)",
      "alpha2": "KY",
      "alpha3": "CYM",
      "numeric": "136"
    },
    {
      "name": "Central African Republic (the)",
      "alpha2": "CF",
      "alpha3": "CAF",
      "numeric": "140"
    },
    {
      "name": "Chad",
      "alpha2": "TD",
      "alpha3": "TCD",
      "numeric": "148"
    },
    {
      "name": "Chile",
      "alpha2": "CL",
      "alpha3": "CHL",
      "numeric": "152"
    },
    {
      "name": "China",
      "alpha2": "CN",
      "alpha3": "CHN",
      "numeric": "156"
    },
    {
      "name": "Christmas Island",
      "alpha2": "CX",
      "alpha3": "CXR",
      "numeric": "162"
    },
    {
      "name": "Cocos (Keeling) Islands (the)",
      "alpha2": "CC",
      "alpha3": "CCK",
      "numeric": "166"
    },
    {
      "name": "Colombia",
      "alpha2": "CO",
      "alpha3": "COL",
      "numeric": "170"
    },
    {
      "name": "Comoros (the)",
      "alpha2": "KM",
      "alpha3": "COM",
      "numeric": "174"
    },
    {
      "name": "Congo (the Democratic Republic of the)",
      "alpha2": "CD",
      "alpha3": "COD",
      "numeric": "180"
    },
    {
      "name": "Congo (the)",
      "alpha2": "CG",
      "alpha3": "COG",
      "numeric": "178"
    },
    {
      "name": "Cook Islands (the)",
      "alpha2": "CK",
      "alpha3": "COK",
      "numeric": "184"
    },
    {
      "name": "Costa Rica",
      "alpha2": "CR",
      "alpha3": "CRI",
      "numeric": "188"
    },
    {
      "name": "Croatia",
      "alpha2": "HR",
      "alpha3": "HRV",
      "numeric": "191"
    },
    {
      "name": "Cuba",
      "alpha2": "CU",
      "alpha3": "CUB",
      "numeric": "192"
    },
    {
      "name": "Curaçao",
      "alpha2": "CW",
      "alpha3": "CUW",
      "numeric": "531"
    },
    {
      "name": "Cyprus",
      "alpha2": "CY",
      "alpha3": "CYP",
      "numeric": "196"
    },
    {
      "name": "Czechia",
      "alpha2": "CZ",
      "alpha3": "CZE",
      "numeric": "203"
    },
    {
      "name": "Côte d'Ivoire",
      "alpha2": "CI",
      "alpha3": "CIV",
      "numeric": "384"
    },
    {
      "name": "Denmark",
      "alpha2": "DK",
      "alpha3": "DNK",
      "numeric": "208"
    },
    {
      "name": "Djibouti",
      "alpha2": "DJ",
      "alpha3": "DJI",
      "numeric": "262"
    },
    {
      "name": "Dominica",
      "alpha2": "DM",
      "alpha3": "DMA",
      "numeric": "212"
    },
    {
      "name": "Dominican Republic (the)",
      "alpha2": "DO",
      "alpha3": "DOM",
      "numeric": "214"
    },
    {
      "name": "Ecuador",
      "alpha2": "EC",
      "alpha3": "ECU",
      "numeric": "218"
    },
    {
      "name": "Egypt",
      "alpha2": "EG",
      "alpha3": "EGY",
      "numeric": "818"
    },
    {
      "name": "El Salvador",
      "alpha2": "SV",
      "alpha3": "SLV",
      "numeric": "222"
    },
    {
      "name": "Equatorial Guinea",
      "alpha2": "GQ",
      "alpha3": "GNQ",
      "numeric": "226"
    },
    {
      "name": "Eritrea",
      "alpha2": "ER",
      "alpha3": "ERI",
      "numeric": "232"
    },
    {
      "name": "Estonia",
      "alpha2": "EE",
      "alpha3": "EST",
      "numeric": "233"
    },
    {
      "name": "Eswatini",
      "alpha2": "SZ",
      "alpha3": "SWZ",
      "numeric": "748"
    },
    {
      "name": "Ethiopia",
      "alpha2": "ET",
      "alpha3": "ETH",
      "numeric": "231"
    },
    {
      "name": "Falkland Islands (the) [Malvinas]",
      "alpha2": "FK",
      "alpha3": "FLK",
      "numeric": "238"
    },
    {
      "name": "Faroe Islands (the)",
      "alpha2": "FO",
      "alpha3": "FRO",
      "numeric": "234"
    },
    {
      "name": "Fiji",
      "alpha2": "FJ",
      "alpha3": "FJI",
      "numeric": "242"
    },
    {
      "name": "Finland",
      "alpha2": "FI",
      "alpha3": "FIN",
      "numeric": "246"
    },
    {
      "name": "France",
      "alpha2": "FR",
      "alpha3": "FRA",
      "numeric": "250"
    },
    {
      "name": "French Guiana",
      "alpha2": "GF",
      "alpha3": "GUF",
      "numeric": "254"
    },
    {
      "name": "French Polynesia",
      "alpha2": "PF",
      "alpha3": "PYF",
      "numeric": "258"
    },
    {
      "name": "French Southern Territories (the)",
      "alpha2": "TF",
      "alpha3": "ATF",
      "numeric": "260"
    },
    {
      "name": "Gabon",
      "alpha2": "GA",
      "alpha3": "GAB",
      "numeric": "266"
    },
    {
      "name": "Gambia (the)",
      "alpha2": "GM",
      "alpha3": "GMB",
      "numeric": "270"
    },
    {
      "name": "Georgia",
      "alpha2": "GE",
      "alpha3": "GEO",
      "numeric": "268"
    },
    {
      "name": "Germany",
      "alpha2": "DE",
      "alpha3": "DEU",
      "numeric": "276"
    },
    {
      "name": "Ghana",
      "alpha2": "GH",
      "alpha3": "GHA",
      "numeric": "288"
    },
    {
      "name": "Gibraltar",
      "alpha2": "GI",
      "alpha3": "GIB",
      "numeric": "292"
    },
    {
      "name": "Greece",
      "alpha2": "GR",
      "alpha3": "GRC",
      "numeric": "300"
    },
    {
      "name": "Greenland",
      "alpha2": "GL",
      "alpha3": "GRL",
      "numeric": "304"
    },
    {
      "name": "Grenada",
      "alpha2": "GD",
      "alpha3": "GRD",
      "numeric": "308"
    },
    {
      "name": "Guadeloupe",
      "alpha2": "GP",
      "alpha3": "GLP",
      "numeric": "312"
    },
    {
      "name": "Guam",
      "alpha2": "GU",
      "alpha3": "GUM",
      "numeric": "316"
    },
    {
      "name": "Guatemala",
      "alpha2": "GT",
      "alpha3": "GTM",
      "numeric": "320"
    },
    {
      "name": "Guernsey",
      "alpha2": "GG",
      "alpha3": "GGY",
      "numeric": "831"
    },
    {
      "name": "Guinea",
      "alpha2": "GN",
      "alpha3": "GIN",
      "numeric": "324"
    },
    {
      "name": "Guinea-Bissau",
      "alpha2": "GW",
      "alpha3": "GNB",
      "numeric": "624"
    },
    {
      "name": "Guyana",
      "alpha2": "GY",
      "alpha3": "GUY",
      "numeric": "328"
    },
    {
      "name": "Haiti",
      "alpha2": "HT",
      "alpha3": "HTI",
      "numeric": "332"
    },
    {
      "name": "Heard Island and McDonald Islands",
      "alpha2": "HM",
      "alpha3": "HMD",
      "numeric": "334"
    },
    {
      "name": "Holy See (the)",
      "alpha2": "VA",
      "alpha3": "VAT",
      "numeric": "336"
    },
    {
      "name": "Honduras",
      "alpha2": "HN",
      "alpha3": "HND",
      "numeric": "340"
    },
    {
      "name": "Hong Kong",
      "alpha2": "HK",
      "alpha3": "HKG",
      "numeric": "344"
    },
    {
      "name": "Hungary",
      "alpha2": "HU",
      "alpha3": "HUN",
      "numeric": "348"
    },
    {
      "name": "Iceland",
      "alpha2": "IS",
      "alpha3": "ISL",
      "numeric": "352"
    },
    {
      "name": "India",
      "alpha2": "IN",
      "alpha3": "IND",
      "numeric": "356"
    },
    {
      "name": "Indonesia",
      "alpha2": "ID",
      "alpha3": "IDN",
      "numeric": "360"
    },
    {
      "name": "Iran (Islamic Republic of)",
      "alpha2": "IR",
      "alpha3": "IRN",
      "numeric": "364"
    },
    {
      "name": "Iraq",
      "alpha2": "IQ",
      "alpha3": "IRQ",
      "numeric": "368"
    },
    {
      "name": "Ireland",
      "alpha2": "IE",
      "alpha3": "IRL",
      "numeric": "372"
    },
    {
      "name": "Isle of Man",
      "alpha2": "IM",
      "alpha3": "IMN",
      "numeric": "833"
    },
    {
      "name": "Israel",
      "alpha2": "IL",
      "alpha3": "ISR",
      "numeric": "376"
    },
    {
      "name": "Italy",
      "alpha2": "IT",
      "alpha3": "ITA",
      "numeric": "380"
    },
    {
      "name": "Jamaica",
      "alpha2": "JM",
      "alpha3": "JAM",
      "numeric": "388"
    },
    {
      "name": "Japan",
      "alpha2": "JP",
      "alpha3": "JPN",
      "numeric": "392"
    },
    {
      "name": "Jersey",
      "alpha2": "JE",
      "alpha3": "JEY",
      "numeric": "832"
    },
    {
      "name": "Jordan",
      "alpha2": "JO",
      "alpha3": "JOR",
      "numeric": "400"
    },
    {
      "name": "Kazakhstan",
      "alpha2": "KZ",
      "alpha3": "KAZ",
      "numeric": "398"
    },
    {
      "name": "Kenya",
      "alpha2": "KE",
      "alpha3": "KEN",
      "numeric": "404"
    },
    {
      "name": "Kiribati",
      "alpha2": "KI",
      "alpha3": "KIR",
      "numeric": "296"
    },
    {
      "name": "Korea (the Democratic People's Republic of)",
      "alpha2": "KP",
      "alpha3": "PRK",
      "numeric": "408"
    },
    {
      "name": "Korea (the Republic of)",
      "alpha2": "KR",
      "alpha3": "KOR",
      "numeric": "410"
    },
    {
      "name": "Kuwait",
      "alpha2": "KW",
      "alpha3": "KWT",
      "numeric": "414"
    },
    {
      "name": "Kyrgyzstan",
      "alpha2": "KG",
      "alpha3": "KGZ",
      "numeric": "417"
    },
    {
      "name": "Lao People's Democratic Republic (the)",
      "alpha2": "LA",
      "alpha3": "LAO",
      "numeric": "418"
    },
    {
      "name": "Latvia",
      "alpha2": "LV",
      "alpha3": "LVA",
      "numeric": "428"
    },
    {
      "name": "Lebanon",
      "alpha2": "LB",
      "alpha3": "LBN",
      "numeric": "422"
    },
    {
      "name": "Lesotho",
      "alpha2": "LS",
      "alpha3": "LSO",
      "numeric": "426"
    },
    {
      "name": "Liberia",
      "alpha2": "LR",
      "alpha3": "LBR",
      "numeric": "430"
    },
    {
      "name": "Libya",
      "alpha2": "LY",
      "alpha3": "LBY",
      "numeric": "434"
    },
    {
      "name": "Liechtenstein",
      "alpha2": "LI",
      "alpha3": "LIE",
      "numeric": "438"
    },
    {
      "name": "Lithuania",
      "alpha2": "LT",
      "alpha3": "LTU",
      "numeric": "440"
    },
    {
      "name": "Luxembourg",
      "alpha2": "LU",
      "alpha3": "LUX",
      "numeric": "442"
    },
    {
      "name": "Macao",
      "alpha2": "MO",
      "alpha3": "MAC",
      "numeric": "446"
    },
    {
      "name": "Madagascar",
      "alpha2": "MG",
      "alpha3": "MDG",
      "numeric": "450"
    },
    {
      "name": "Malawi",
      "alpha2": "MW",
      "alpha3": "MWI",
      "numeric": "454"
    },
    {
      "name": "Malaysia",
      "alpha2": "MY",
      "alpha3": "MYS",
      "numeric": "458"
    },
    {
      "name": "Maldives",
      "alpha2": "MV",
      "alpha3": "MDV",
      "numeric": "462"
    },
    {
      "name": "Mali",
      "alpha2": "ML",
      "alpha3": "MLI",
      "numeric": "466"
    },
    {
      "name": "Malta",
      "alpha2": "MT",
      "alpha3": "MLT",
      "numeric": "470"
    },
    {
      "name": "Marshall Islands (the)",
      "alpha2": "MH",
      "alpha3": "MHL",
      "numeric": "584"
    },
    {
      "name": "Martinique",
      "alpha2": "MQ",
      "alpha3": "MTQ",
      "numeric": "474"
    },
    {
      "name": "Mauritania",
      "alpha2": "MR",
      "alpha3": "MRT",
      "numeric": "478"
    },
    {
      "name": "Mauritius",
      "alpha2": "MU",
      "alpha3": "MUS",
      "numeric": "480"
    },
    {
      "name": "Mayotte",
      "alpha2": "YT",
      "alpha3": "MYT",
      "numeric": "175"
    },
    {
      "name": "Mexico",
      "alpha2": "MX",
      "alpha3": "MEX",
      "numeric": "484"
    },
    {
      "name": "Micronesia (Federated States of)",
      "alpha2": "FM",
      "alpha3": "FSM",
      "numeric": "583"
    },
    {
      "name": "Moldova (the Republic of)",
      "alpha2": "MD",
      "alpha3": "MDA",
      "numeric": "498"
    },
    {
      "name": "Monaco",
      "alpha2": "MC",
      "alpha3": "MCO",
      "numeric": "492"
    },
    {
      "name": "Mongolia",
      "alpha2": "MN",
      "alpha3": "MNG",
      "numeric": "496"
    },
    {
      "name": "Montenegro",
      "alpha2": "ME",
      "alpha3": "MNE",
      "numeric": "499"
    },
    {
      "name": "Montserrat",
      "alpha2": "MS",
      "alpha3": "MSR",
      "numeric": "500"
    },
    {
      "name": "Morocco",
      "alpha2": "MA",
      "alpha3": "MAR",
      "numeric": "504"
    },
    {
      "name": "Mozambique",
      "alpha2": "MZ",
      "alpha3": "MOZ",
      "numeric": "508"
    },
    {
      "name": "Myanmar",
      "alpha2": "MM",
      "alpha3": "MMR",
      "numeric": "104"
    },
    {
      "name": "Namibia",
      "alpha2": "NA",
      "alpha3": "NAM",
      "numeric": "516"
    },
    {
      "name": "Nauru",
      "alpha2": "NR",
      "alpha3": "NRU",
      "numeric": "520"
    },
    {
      "name": "Nepal",
      "alpha2": "NP",
      "alpha3": "NPL",
      "numeric": "524"
    },
    {
      "name": "Netherlands (the)",
      "alpha2": "NL",
      "alpha3": "NLD",
      "numeric": "528"
    },
    {
      "name": "New Caledonia",
      "alpha2": "NC",
      "alpha3": "NCL",
      "numeric": "540"
    },
    {
      "name": "New Zealand",
      "alpha2": "NZ",
      "alpha3": "NZL",
      "numeric": "554"
    },
    {
      "name": "Nicaragua",
      "alpha2": "NI",
      "alpha3": "NIC",
      "numeric": "558"
    },
    {
      "name": "Niger (the)",
      "alpha2": "NE",
      "alpha3": "NER",
      "numeric": "562"
    },
    {
      "name": "Nigeria",
      "alpha2": "NG",
      "alpha3": "NGA",
      "numeric": "566"
    },
    {
      "name": "Niue",
      "alpha2": "NU",
      "alpha3": "NIU",
      "numeric": "570"
    },
    {
      "name": "Norfolk Island",
      "alpha2": "NF",
      "alpha3": "NFK",
      "numeric": "574"
    },
    {
      "name": "Northern Mariana Islands (the)",
      "alpha2": "MP",
      "alpha3": "MNP",
      "numeric": "580"
    },
    {
      "name": "Norway",
      "alpha2": "NO",
      "alpha3": "NOR",
      "numeric": "578"
    },
    {
      "name": "Oman",
      "alpha2": "OM",
      "alpha3": "OMN",
      "numeric": "512"
    },
    {
      "name": "Pakistan",
      "alpha2": "PK",
      "alpha3": "PAK",
      "numeric": "586"
    },
    {
      "name": "Palau",
      "alpha2": "PW",
      "alpha3": "PLW",
      "numeric": "585"
    },
    {
      "name": "Palestine, State of",
      "alpha2": "PS",
      "alpha3": "PSE",
      "numeric": "275"
    },
    {
      "name": "Panama",
      "alpha2": "PA",
      "alpha3": "PAN",
      "numeric": "591"
    },
    {
      "name": "Papua New Guinea",
      "alpha2": "PG",
      "alpha3": "PNG",
      "numeric": "598"
    },
    {
      "name": "Paraguay",
      "alpha2": "PY",
      "alpha3": "PRY",
      "numeric": "600"
    },
    {
      "name": "Peru",
      "alpha2": "PE",
      "alpha3": "PER",
      "numeric": "604"
    },
    {
      "name": "Philippines (the)",
      "alpha2": "PH",
      "alpha3": "PHL",
      "numeric": "608"
    },
    {
      "name": "Pitcairn",
      "alpha2": "PN",
      "alpha3": "PCN",
      "numeric": "612"
    },
    {
      "name": "Poland",
      "alpha2": "PL",
      "alpha3": "POL",
      "numeric": "616"
    },
    {
      "name": "Portugal",
      "alpha2": "PT",
      "alpha3": "PRT",
      "numeric": "620"
    },
    {
      "name": "Puerto Rico",
      "alpha2": "PR",
      "alpha3": "PRI",
      "numeric": "630"
    },
    {
      "name": "Qatar",
      "alpha2": "QA",
      "alpha3": "QAT",
      "numeric": "634"
    },
    {
      "name": "Republic of North Macedonia",
      "alpha2": "MK",
      "alpha3": "MKD",
      "numeric": "807"
    },
    {
      "name": "Romania",
      "alpha2": "RO",
      "alpha3": "ROU",
      "numeric": "642"
    },
    {
      "name": "Russian Federation (the)",
      "alpha2": "RU",
      "alpha3": "RUS",
      "numeric": "643"
    },
    {
      "name": "Rwanda",
      "alpha2": "RW",
      "alpha3": "RWA",
      "numeric": "646"
    },
    {
      "name": "Réunion",
      "alpha2": "RE",
      "alpha3": "REU",
      "numeric": "638"
    },
    {
      "name": "Saint Barthélemy",
      "alpha2": "BL",
      "alpha3": "BLM",
      "numeric": "652"
    },
    {
      "name": "Saint Helena, Ascension and Tristan da Cunha",
      "alpha2": "SH",
      "alpha3": "SHN",
      "numeric": "654"
    },
    {
      "name": "Saint Kitts and Nevis",
      "alpha2": "KN",
      "alpha3": "KNA",
      "numeric": "659"
    },
    {
      "name": "Saint Lucia",
      "alpha2": "LC",
      "alpha3": "LCA",
      "numeric": "662"
    },
    {
      "name": "Saint Martin (French part)",
      "alpha2": "MF",
      "alpha3": "MAF",
      "numeric": "663"
    },
    {
      "name": "Saint Pierre and Miquelon",
      "alpha2": "PM",
      "alpha3": "SPM",
      "numeric": "666"
    },
    {
      "name": "Saint Vincent and the Grenadines",
      "alpha2": "VC",
      "alpha3": "VCT",
      "numeric": "670"
    },
    {
      "name": "Samoa",
      "alpha2": "WS",
      "alpha3": "WSM",
      "numeric": "882"
    },
    {
      "name": "San Marino",
      "alpha2": "SM",
      "alpha3": "SMR",
      "numeric": "674"
    },
    {
      "name": "Sao Tome and Principe",
      "alpha2": "ST",
      "alpha3": "STP",
      "numeric": "678"
    },
    {
      "name": "Saudi Arabia",
      "alpha2": "SA",
      "alpha3": "SAU",
      "numeric": "682"
    },
    {
      "name": "Senegal",
      "alpha2": "SN",
      "alpha3": "SEN",
      "numeric": "686"
    },
    {
      "name": "Serbia",
      "alpha2": "RS",
      "alpha3": "SRB",
      "numeric": "688"
    },
    {
      "name": "Seychelles",
      "alpha2": "SC",
      "alpha3": "SYC",
      "numeric": "690"
    },
    {
      "name": "Sierra Leone",
      "alpha2": "SL",
      "alpha3": "SLE",
      "numeric": "694"
    },
    {
      "name": "Singapore",
      "alpha2": "SG",
      "alpha3": "SGP",
      "numeric": "702"
    },
    {
      "name": "Sint Maarten (Dutch part)",
      "alpha2": "SX",
      "alpha3": "SXM",
      "numeric": "534"
    },
    {
      "name": "Slovakia",
      "alpha2": "SK",
      "alpha3": "SVK",
      "numeric": "703"
    },
    {
      "name": "Slovenia",
      "alpha2": "SI",
      "alpha3": "SVN",
      "numeric": "705"
    },
    {
      "name": "Solomon Islands",
      "alpha2": "SB",
      "alpha3": "SLB",
      "numeric": "090"
    },
    {
      "name": "Somalia",
      "alpha2": "SO",
      "alpha3": "SOM",
      "numeric": "706"
    },
    {
      "name": "South Africa",
      "alpha2": "ZA",
      "alpha3": "ZAF",
      "numeric": "710"
    },
    {
      "name": "South Georgia and the South Sandwich Islands",
      "alpha2": "GS",
      "alpha3": "SGS",
      "numeric": "239"
    },
    {
      "name": "South Sudan",
      "alpha2": "SS",
      "alpha3": "SSD",
      "numeric": "728"
    },
    {
      "name": "Spain",
      "alpha2": "ES",
      "alpha3": "ESP",
      "numeric": "724"
    },
    {
      "name": "Sri Lanka",
      "alpha2": "LK",
      "alpha3": "LKA",
      "numeric": "144"
    },
    {
      "name": "Sudan (the)",
      "alpha2": "SD",
      "alpha3": "SDN",
      "numeric": "729"
    },
    {
      "name": "Suriname",
      "alpha2": "SR",
      "alpha3": "SUR",
      "numeric": "740"
    },
    {
      "name": "Svalbard and Jan Mayen",
      "alpha2": "SJ",
      "alpha3": "SJM",
      "numeric": "744"
    },
    {
      "name": "Sweden",
      "alpha2": "SE",
      "alpha3": "SWE",
      "numeric": "752"
    },
    {
      "name": "Switzerland",
      "alpha2": "CH",
      "alpha3": "CHE",
      "numeric": "756"
    },
    {
      "name": "Syrian Arab Republic",
      "alpha2": "SY",
      "alpha3": "SYR",
      "numeric": "760"
    },
    {
      "name": "Taiwan (Province of China)",
      "alpha2": "TW",
      "alpha3": "TWN",
      "numeric": "158"
    },
    {
      "name": "Tajikistan",
      "alpha2": "TJ",
      "alpha3": "TJK",
      "numeric": "762"
    },
    {
      "name": "Tanzania, United Republic of",
      "alpha2": "TZ",
      "alpha3": "TZA",
      "numeric": "834"
    },
    {
      "name": "Thailand",
      "alpha2": "TH",
      "alpha3": "THA",
      "numeric": "764"
    },
    {
      "name": "Timor-Leste",
      "alpha2": "TL",
      "alpha3": "TLS",
      "numeric": "626"
    },
    {
      "name": "Togo",
      "alpha2": "TG",
      "alpha3": "TGO",
      "numeric": "768"
    },
    {
      "name": "Tokelau",
      "alpha2": "TK",
      "alpha3": "TKL",
      "numeric": "772"
    },
    {
      "name": "Tonga",
      "alpha2": "TO",
      "alpha3": "TON",
      "numeric": "776"
    },
    {
      "name": "Trinidad and Tobago",
      "alpha2": "TT",
      "alpha3": "TTO",
      "numeric": "780"
    },
    {
      "name": "Tunisia",
      "alpha2": "TN",
      "alpha3": "TUN",
      "numeric": "788"
    },
    {
      "name": "Turkey",
      "alpha2": "TR",
      "alpha3": "TUR",
      "numeric": "792"
    },
    {
      "name": "Turkmenistan",
      "alpha2": "TM",
      "alpha3": "TKM",
      "numeric": "795"
    },
    {
      "name": "Turks and Caicos Islands (the)",
      "alpha2": "TC",
      "alpha3": "TCA",
      "numeric": "796"
    },
    {
      "name": "Tuvalu",
      "alpha2": "TV",
      "alpha3": "TUV",
      "numeric": "798"
    },
    {
      "name": "Uganda",
      "alpha2": "UG",
      "alpha3": "UGA",
      "numeric": "800"
    },
    {
      "name": "Ukraine",
      "alpha2": "UA",
      "alpha3": "UKR",
      "numeric": "804"
    },
    {
      "name": "United Arab Emirates (the)",
      "alpha2": "AE",
      "alpha3": "ARE",
      "numeric": "784"
    },
    {
      "name": "United Kingdom of Great Britain and Northern Ireland (the)",
      "alpha2": "GB",
      "alpha3": "GBR",
      "numeric": "826"
    },
    {
      "name": "United States Minor Outlying Islands (the)",
      "alpha2": "UM",
      "alpha3": "UMI",
      "numeric": "581"
    },
    {
      "name": "United States of America (the)",
      "alpha2": "US",
      "alpha3": "USA",
      "numeric": "840"
    },
    {
      "name": "Uruguay",
      "alpha2": "UY",
      "alpha3": "URY",
      "numeric": "858"
    },
    {
      "name": "Uzbekistan",
      "alpha2": "UZ",
      "alpha3": "UZB",
      "numeric": "860"
    },
    {
      "name": "Vanuatu",
      "alpha2": "VU",
      "alpha3": "VUT",
      "numeric": "548"
    },
    {
      "name": "Venezuela (Bolivarian Republic of)",
      "alpha2": "VE",
      "alpha3": "VEN",
      "numeric": "862"
    },
    {
      "name": "Viet Nam",
      "alpha2": "VN",
      "alpha3": "VNM",
      "numeric": "704"
    },
    {
      "name": "Virgin Islands (British)",
      "alpha2": "VG",
      "alpha3": "VGB",
      "numeric": "092"
    },
    {
      "name": "Virgin Islands (U.S.)",
      "alpha2": "VI",
      "alpha3": "VIR",
      "numeric": "850"
    },
    {
      "name": "Wallis and Futuna",
      "alpha2": "WF",
      "alpha3": "WLF",
      "numeric": "876"
    },
    {
      "name": "Western Sahara",
      "alpha2": "EH",
      "alpha3": "ESH",
      "numeric": "732"
    },
    {
      "name": "Yemen",
      "alpha2": "YE",
      "alpha3": "YEM",
      "numeric": "887"
    },
    {
      "name": "Zambia",
      "alpha2": "ZM",
      "alpha3": "ZMB",
      "numeric": "894"
    },
    {
      "name": "Zimbabwe",
      "alpha2": "ZW",
      "alpha3": "ZWE",
      "numeric": "716"
    },
    {
      "name": "Åland Islands",
      "alpha2": "AX",
      "alpha3": "ALA",
      "numeric": "248"
    }
  ]

// Map alpha2 code to object containing nationality, phone code, country name, and alpha2
const countryCodeToDetails: Record<string, {
    alpha2: string;
    countryName: string;
    nationality: string;
    phoneCode: string;
}> = {};

countryList.forEach(country => {
    const alpha2 = country.alpha2;
    countryCodeToDetails[alpha2] = {
        alpha2: alpha2,
        countryName: country.name,
        nationality: countryCodeToNationality[alpha2] || "Unknown",
        phoneCode: countryCodeToCountry[alpha2] || "Unknown"
    };
});

export {
    countryCodeToNationality,
    countryCodeToCountry,
    countryCodeToDetails
}
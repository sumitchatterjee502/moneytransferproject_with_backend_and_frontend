"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import Image from "next/image";

type Country = {
  country: string;
  shortName: string; // e.g. "UK"
  code: string;      // e.g. "+44"
  flag: string;
};

type CountryCodeSelectorProps = {
  onSelectionChange: (dialCode: string) => void; // emits "+44"
  defaultValue?: string; // shortName, e.g. "UK"
  isDisable?: boolean;
};

  // Country phone codes data
  const countriesData = [
    { "country": "Afghanistan", "shortName": "AF", "code": "+93", "flag": "https://flagsapi.com/AF/flat/64.png" },
    { "country": "Albania", "shortName": "AL", "code": "+355", "flag": "https://flagsapi.com/AL/flat/64.png" },
    { "country": "Algeria", "shortName": "DZ", "code": "+213", "flag": "https://flagsapi.com/DZ/flat/64.png" },
    { "country": "American Samoa", "shortName": "AS", "code": "+1", "flag": "https://flagsapi.com/AS/flat/64.png" },
    { "country": "Andorra", "shortName": "AD", "code": "+376", "flag": "https://flagsapi.com/AD/flat/64.png" },
    { "country": "Angola", "shortName": "AO", "code": "+244", "flag": "https://flagsapi.com/AO/flat/64.png" },
    { "country": "Anguilla", "shortName": "AI", "code": "+1", "flag": "https://flagsapi.com/AI/flat/64.png" },
    { "country": "Antarctica", "shortName": "AQ", "code": "+672", "flag": "https://flagsapi.com/AQ/flat/64.png" },
    { "country": "Antigua and Barbuda", "shortName": "AG", "code": "+1", "flag": "https://flagsapi.com/AG/flat/64.png" },
    { "country": "Argentina", "shortName": "AR", "code": "+54", "flag": "https://flagsapi.com/AR/flat/64.png" },
    { "country": "Armenia", "shortName": "AM", "code": "+374", "flag": "https://flagsapi.com/AM/flat/64.png" },
    { "country": "Aruba", "shortName": "AW", "code": "+297", "flag": "https://flagsapi.com/AW/flat/64.png" },
    { "country": "Australia", "shortName": "AU", "code": "+61", "flag": "https://flagsapi.com/AU/flat/64.png" },
    { "country": "Austria", "shortName": "AT", "code": "+43", "flag": "https://flagsapi.com/AT/flat/64.png" },
    { "country": "Azerbaijan", "shortName": "AZ", "code": "+994", "flag": "https://flagsapi.com/AZ/flat/64.png" },
    { "country": "Bahamas", "shortName": "BS", "code": "+1", "flag": "https://flagsapi.com/BS/flat/64.png" },
    { "country": "Bahrain", "shortName": "BH", "code": "+973", "flag": "https://flagsapi.com/BH/flat/64.png" },
    { "country": "Bangladesh", "shortName": "BD", "code": "+880", "flag": "https://flagsapi.com/BD/flat/64.png" },
    { "country": "Barbados", "shortName": "BB", "code": "+1", "flag": "https://flagsapi.com/BB/flat/64.png" },
    { "country": "Belarus", "shortName": "BY", "code": "+375", "flag": "https://flagsapi.com/BY/flat/64.png" },
    { "country": "Belgium", "shortName": "BE", "code": "+32", "flag": "https://flagsapi.com/BE/flat/64.png" },
    { "country": "Belize", "shortName": "BZ", "code": "+501", "flag": "https://flagsapi.com/BZ/flat/64.png" },
    { "country": "Benin", "shortName": "BJ", "code": "+229", "flag": "https://flagsapi.com/BJ/flat/64.png" },
    { "country": "Bermuda", "shortName": "BM", "code": "+1", "flag": "https://flagsapi.com/BM/flat/64.png" },
    { "country": "Bhutan", "shortName": "BT", "code": "+975", "flag": "https://flagsapi.com/BT/flat/64.png" },
    { "country": "Bolivia", "shortName": "BO", "code": "+591", "flag": "https://flagsapi.com/BO/flat/64.png" },
    { "country": "Bosnia and Herzegovina", "shortName": "BA", "code": "+387", "flag": "https://flagsapi.com/BA/flat/64.png" },
    { "country": "Botswana", "shortName": "BW", "code": "+267", "flag": "https://flagsapi.com/BW/flat/64.png" },
    { "country": "Brazil", "shortName": "BR", "code": "+55", "flag": "https://flagsapi.com/BR/flat/64.png" },
    { "country": "British Virgin Islands", "shortName": "VG", "code": "+1", "flag": "https://flagsapi.com/VG/flat/64.png" },
    { "country": "Brunei", "shortName": "BN", "code": "+673", "flag": "https://flagsapi.com/BN/flat/64.png" },
    { "country": "Bulgaria", "shortName": "BG", "code": "+359", "flag": "https://flagsapi.com/BG/flat/64.png" },
    { "country": "Burkina Faso", "shortName": "BF", "code": "+226", "flag": "https://flagsapi.com/BF/flat/64.png" },
    { "country": "Burundi", "shortName": "BI", "code": "+257", "flag": "https://flagsapi.com/BI/flat/64.png" },
    { "country": "Cambodia", "shortName": "KH", "code": "+855", "flag": "https://flagsapi.com/KH/flat/64.png" },
    { "country": "Cameroon", "shortName": "CM", "code": "+237", "flag": "https://flagsapi.com/CM/flat/64.png" },
    { "country": "Canada", "shortName": "CA", "code": "+1", "flag": "https://flagsapi.com/CA/flat/64.png" },
    { "country": "Cape Verde", "shortName": "CV", "code": "+238", "flag": "https://flagsapi.com/CV/flat/64.png" },
    { "country": "Cayman Islands", "shortName": "KY", "code": "+1", "flag": "https://flagsapi.com/KY/flat/64.png" },
    { "country": "Central African Republic", "shortName": "CF", "code": "+236", "flag": "https://flagsapi.com/CF/flat/64.png" },
    { "country": "Chad", "shortName": "TD", "code": "+235", "flag": "https://flagsapi.com/TD/flat/64.png" },
    { "country": "Chile", "shortName": "CL", "code": "+56", "flag": "https://flagsapi.com/CL/flat/64.png" },
    { "country": "China", "shortName": "CN", "code": "+86", "flag": "https://flagsapi.com/CN/flat/64.png" },
    { "country": "Christmas Island", "shortName": "CX", "code": "+61", "flag": "https://flagsapi.com/CX/flat/64.png" },
    { "country": "Cocos Islands", "shortName": "CC", "code": "+61", "flag": "https://flagsapi.com/CC/flat/64.png" },
    { "country": "Colombia", "shortName": "CO", "code": "+57", "flag": "https://flagsapi.com/CO/flat/64.png" },
    { "country": "Comoros", "shortName": "KM", "code": "+269", "flag": "https://flagsapi.com/KM/flat/64.png" },
    { "country": "Cook Islands", "shortName": "CK", "code": "+682", "flag": "https://flagsapi.com/CK/flat/64.png" },
    { "country": "Costa Rica", "shortName": "CR", "code": "+506", "flag": "https://flagsapi.com/CR/flat/64.png" },
    { "country": "Croatia", "shortName": "HR", "code": "+385", "flag": "https://flagsapi.com/HR/flat/64.png" },
    { "country": "Cuba", "shortName": "CU", "code": "+53", "flag": "https://flagsapi.com/CU/flat/64.png" },
    { "country": "Curacao", "shortName": "CW", "code": "+599", "flag": "https://flagsapi.com/CW/flat/64.png" },
    { "country": "Cyprus", "shortName": "CY", "code": "+357", "flag": "https://flagsapi.com/CY/flat/64.png" },
    { "country": "Czech Republic", "shortName": "CZ", "code": "+420", "flag": "https://flagsapi.com/CZ/flat/64.png" },
    { "country": "Democratic Republic of the Congo", "shortName": "CD", "code": "+243", "flag": "https://flagsapi.com/CD/flat/64.png" },
    { "country": "Denmark", "shortName": "DK", "code": "+45", "flag": "https://flagsapi.com/DK/flat/64.png" },
    { "country": "Djibouti", "shortName": "DJ", "code": "+253", "flag": "https://flagsapi.com/DJ/flat/64.png" },
    { "country": "Dominica", "shortName": "DM", "code": "+1", "flag": "https://flagsapi.com/DM/flat/64.png" },
    { "country": "Dominican Republic", "shortName": "DO", "code": "+1", "flag": "https://flagsapi.com/DO/flat/64.png" },
    { "country": "East Timor", "shortName": "TL", "code": "+670", "flag": "https://flagsapi.com/TL/flat/64.png" },
    { "country": "Ecuador", "shortName": "EC", "code": "+593", "flag": "https://flagsapi.com/EC/flat/64.png" },
    { "country": "Egypt", "shortName": "EG", "code": "+20", "flag": "https://flagsapi.com/EG/flat/64.png" },
    { "country": "El Salvador", "shortName": "SV", "code": "+503", "flag": "https://flagsapi.com/SV/flat/64.png" },
    { "country": "Equatorial Guinea", "shortName": "GQ", "code": "+240", "flag": "https://flagsapi.com/GQ/flat/64.png" },
    { "country": "Eritrea", "shortName": "ER", "code": "+291", "flag": "https://flagsapi.com/ER/flat/64.png" },
    { "country": "Estonia", "shortName": "EE", "code": "+372", "flag": "https://flagsapi.com/EE/flat/64.png" },
    { "country": "Eswatini", "shortName": "SZ", "code": "+268", "flag": "https://flagsapi.com/SZ/flat/64.png" },
    { "country": "Ethiopia", "shortName": "ET", "code": "+251", "flag": "https://flagsapi.com/ET/flat/64.png" },
    { "country": "Falkland Islands", "shortName": "FK", "code": "+500", "flag": "https://flagsapi.com/FK/flat/64.png" },
    { "country": "Faroe Islands", "shortName": "FO", "code": "+298", "flag": "https://flagsapi.com/FO/flat/64.png" },
    { "country": "Fiji", "shortName": "FJ", "code": "+679", "flag": "https://flagsapi.com/FJ/flat/64.png" },
    { "country": "Finland", "shortName": "FI", "code": "+358", "flag": "https://flagsapi.com/FI/flat/64.png" },
    { "country": "France", "shortName": "FR", "code": "+33", "flag": "https://flagsapi.com/FR/flat/64.png" },
    { "country": "French Polynesia", "shortName": "PF", "code": "+689", "flag": "https://flagsapi.com/PF/flat/64.png" },
    { "country": "Gabon", "shortName": "GA", "code": "+241", "flag": "https://flagsapi.com/GA/flat/64.png" },
    { "country": "Gambia", "shortName": "GM", "code": "+220", "flag": "https://flagsapi.com/GM/flat/64.png" },
    { "country": "Georgia", "shortName": "GE", "code": "+995", "flag": "https://flagsapi.com/GE/flat/64.png" },
    { "country": "Germany", "shortName": "DE", "code": "+49", "flag": "https://flagsapi.com/DE/flat/64.png" },
    { "country": "Ghana", "shortName": "GH", "code": "+233", "flag": "https://flagsapi.com/GH/flat/64.png" },
    { "country": "Gibraltar", "shortName": "GI", "code": "+350", "flag": "https://flagsapi.com/GI/flat/64.png" },
    { "country": "Greece", "shortName": "GR", "code": "+30", "flag": "https://flagsapi.com/GR/flat/64.png" },
    { "country": "Greenland", "shortName": "GL", "code": "+299", "flag": "https://flagsapi.com/GL/flat/64.png" },
    { "country": "Grenada", "shortName": "GD", "code": "+1", "flag": "https://flagsapi.com/GD/flat/64.png" },
    { "country": "Guam", "shortName": "GU", "code": "+1", "flag": "https://flagsapi.com/GU/flat/64.png" },
    { "country": "Guatemala", "shortName": "GT", "code": "+502", "flag": "https://flagsapi.com/GT/flat/64.png" },
    { "country": "Guernsey", "shortName": "GG", "code": "+44", "flag": "https://flagsapi.com/GG/flat/64.png" },
    { "country": "Guinea", "shortName": "GN", "code": "+224", "flag": "https://flagsapi.com/GN/flat/64.png" },
    { "country": "Guinea-Bissau", "shortName": "GW", "code": "+245", "flag": "https://flagsapi.com/GW/flat/64.png" },
    { "country": "Guyana", "shortName": "GY", "code": "+592", "flag": "https://flagsapi.com/GY/flat/64.png" },
    { "country": "Haiti", "shortName": "HT", "code": "+509", "flag": "https://flagsapi.com/HT/flat/64.png" },
    { "country": "Honduras", "shortName": "HN", "code": "+504", "flag": "https://flagsapi.com/HN/flat/64.png" },
    { "country": "Hong Kong", "shortName": "HK", "code": "+852", "flag": "https://flagsapi.com/HK/flat/64.png" },
    { "country": "Hungary", "shortName": "HU", "code": "+36", "flag": "https://flagsapi.com/HU/flat/64.png" },
    { "country": "Iceland", "shortName": "IS", "code": "+354", "flag": "https://flagsapi.com/IS/flat/64.png" },
    { "country": "India", "shortName": "IN", "code": "+91", "flag": "https://flagsapi.com/IN/flat/64.png" },
    { "country": "Indonesia", "shortName": "ID", "code": "+62", "flag": "https://flagsapi.com/ID/flat/64.png" },
    { "country": "Iran", "shortName": "IR", "code": "+98", "flag": "https://flagsapi.com/IR/flat/64.png" },
    { "country": "Iraq", "shortName": "IQ", "code": "+964", "flag": "https://flagsapi.com/IQ/flat/64.png" },
    { "country": "Ireland", "shortName": "IE", "code": "+353", "flag": "https://flagsapi.com/IE/flat/64.png" },
    { "country": "Isle of Man", "shortName": "IM", "code": "+44", "flag": "https://flagsapi.com/IM/flat/64.png" },
    { "country": "Israel", "shortName": "IL", "code": "+972", "flag": "https://flagsapi.com/IL/flat/64.png" },
    { "country": "Italy", "shortName": "IT", "code": "+39", "flag": "https://flagsapi.com/IT/flat/64.png" },
    { "country": "Ivory Coast", "shortName": "CI", "code": "+225", "flag": "https://flagsapi.com/CI/flat/64.png" },
    { "country": "Jamaica", "shortName": "JM", "code": "+1", "flag": "https://flagsapi.com/JM/flat/64.png" },
    { "country": "Japan", "shortName": "JP", "code": "+81", "flag": "https://flagsapi.com/JP/flat/64.png" },
    { "country": "Jersey", "shortName": "JE", "code": "+44", "flag": "https://flagsapi.com/JE/flat/64.png" },
    { "country": "Jordan", "shortName": "JO", "code": "+962", "flag": "https://flagsapi.com/JO/flat/64.png" },
    { "country": "Kazakhstan", "shortName": "KZ", "code": "+7", "flag": "https://flagsapi.com/KZ/flat/64.png" },
    { "country": "Kenya", "shortName": "KE", "code": "+254", "flag": "https://flagsapi.com/KE/flat/64.png" },
    { "country": "Kiribati", "shortName": "KI", "code": "+686", "flag": "https://flagsapi.com/KI/flat/64.png" },
    { "country": "Kosovo", "shortName": "XK", "code": "+383", "flag": "https://flagsapi.com/XK/flat/64.png" },
    { "country": "Kuwait", "shortName": "KW", "code": "+965", "flag": "https://flagsapi.com/KW/flat/64.png" },
    { "country": "Kyrgyzstan", "shortName": "KG", "code": "+996", "flag": "https://flagsapi.com/KG/flat/64.png" },
    { "country": "Laos", "shortName": "LA", "code": "+856", "flag": "https://flagsapi.com/LA/flat/64.png" },
    { "country": "Latvia", "shortName": "LV", "code": "+371", "flag": "https://flagsapi.com/LV/flat/64.png" },
    { "country": "Lebanon", "shortName": "LB", "code": "+961", "flag": "https://flagsapi.com/LB/flat/64.png" },
    { "country": "Lesotho", "shortName": "LS", "code": "+266", "flag": "https://flagsapi.com/LS/flat/64.png" },
    { "country": "Liberia", "shortName": "LR", "code": "+231", "flag": "https://flagsapi.com/LR/flat/64.png" },
    { "country": "Libya", "shortName": "LY", "code": "+218", "flag": "https://flagsapi.com/LY/flat/64.png" },
    { "country": "Liechtenstein", "shortName": "LI", "code": "+423", "flag": "https://flagsapi.com/LI/flat/64.png" },
    { "country": "Lithuania", "shortName": "LT", "code": "+370", "flag": "https://flagsapi.com/LT/flat/64.png" },
    { "country": "Luxembourg", "shortName": "LU", "code": "+352", "flag": "https://flagsapi.com/LU/flat/64.png" },
    { "country": "Macau", "shortName": "MO", "code": "+853", "flag": "https://flagsapi.com/MO/flat/64.png" },
    { "country": "Madagascar", "shortName": "MG", "code": "+261", "flag": "https://flagsapi.com/MG/flat/64.png" },
    { "country": "Malawi", "shortName": "MW", "code": "+265", "flag": "https://flagsapi.com/MW/flat/64.png" },
    { "country": "Malaysia", "shortName": "MY", "code": "+60", "flag": "https://flagsapi.com/MY/flat/64.png" },
    { "country": "Maldives", "shortName": "MV", "code": "+960", "flag": "https://flagsapi.com/MV/flat/64.png" },
    { "country": "Mali", "shortName": "ML", "code": "+223", "flag": "https://flagsapi.com/ML/flat/64.png" },
    { "country": "Malta", "shortName": "MT", "code": "+356", "flag": "https://flagsapi.com/MT/flat/64.png" },
    { "country": "Marshall Islands", "shortName": "MH", "code": "+692", "flag": "https://flagsapi.com/MH/flat/64.png" },
    { "country": "Mauritania", "shortName": "MR", "code": "+222", "flag": "https://flagsapi.com/MR/flat/64.png" },
    { "country": "Mauritius", "shortName": "MU", "code": "+230", "flag": "https://flagsapi.com/MU/flat/64.png" },
    { "country": "Mayotte", "shortName": "YT", "code": "+262", "flag": "https://flagsapi.com/YT/flat/64.png" },
    { "country": "Mexico", "shortName": "MX", "code": "+52", "flag": "https://flagsapi.com/MX/flat/64.png" },
    { "country": "Micronesia", "shortName": "FM", "code": "+691", "flag": "https://flagsapi.com/FM/flat/64.png" },
    { "country": "Moldova", "shortName": "MD", "code": "+373", "flag": "https://flagsapi.com/MD/flat/64.png" },
    { "country": "Monaco", "shortName": "MC", "code": "+377", "flag": "https://flagsapi.com/MC/flat/64.png" },
    { "country": "Mongolia", "shortName": "MN", "code": "+976", "flag": "https://flagsapi.com/MN/flat/64.png" },
    { "country": "Montenegro", "shortName": "ME", "code": "+382", "flag": "https://flagsapi.com/ME/flat/64.png" },
    { "country": "Montserrat", "shortName": "MS", "code": "+1", "flag": "https://flagsapi.com/MS/flat/64.png" },
    { "country": "Morocco", "shortName": "MA", "code": "+212", "flag": "https://flagsapi.com/MA/flat/64.png" },
    { "country": "Mozambique", "shortName": "MZ", "code": "+258", "flag": "https://flagsapi.com/MZ/flat/64.png" },
    { "country": "Myanmar", "shortName": "MM", "code": "+95", "flag": "https://flagsapi.com/MM/flat/64.png" },
    { "country": "Namibia", "shortName": "NA", "code": "+264", "flag": "https://flagsapi.com/NA/flat/64.png" },
    { "country": "Nauru", "shortName": "NR", "code": "+674", "flag": "https://flagsapi.com/NR/flat/64.png" },
    { "country": "Nepal", "shortName": "NP", "code": "+977", "flag": "https://flagsapi.com/NP/flat/64.png" },
    { "country": "Netherlands", "shortName": "NL", "code": "+31", "flag": "https://flagsapi.com/NL/flat/64.png" },
    { "country": "New Caledonia", "shortName": "NC", "code": "+687", "flag": "https://flagsapi.com/NC/flat/64.png" },
    { "country": "New Zealand", "shortName": "NZ", "code": "+64", "flag": "https://flagsapi.com/NZ/flat/64.png" },
    { "country": "Nicaragua", "shortName": "NI", "code": "+505", "flag": "https://flagsapi.com/NI/flat/64.png" },
    { "country": "Niger", "shortName": "NE", "code": "+227", "flag": "https://flagsapi.com/NE/flat/64.png" },
    { "country": "Nigeria", "shortName": "NG", "code": "+234", "flag": "https://flagsapi.com/NG/flat/64.png" },
    { "country": "Niue", "shortName": "NU", "code": "+683", "flag": "https://flagsapi.com/NU/flat/64.png" },
    { "country": "North Korea", "shortName": "KP", "code": "+850", "flag": "https://flagsapi.com/KP/flat/64.png" },
    { "country": "North Macedonia", "shortName": "MK", "code": "+389", "flag": "https://flagsapi.com/MK/flat/64.png" },
    { "country": "Northern Mariana Islands", "shortName": "MP", "code": "+1", "flag": "https://flagsapi.com/MP/flat/64.png" },
    { "country": "Norway", "shortName": "NO", "code": "+47", "flag": "https://flagsapi.com/NO/flat/64.png" },
    { "country": "Oman", "shortName": "OM", "code": "+968", "flag": "https://flagsapi.com/OM/flat/64.png" },
    { "country": "Pakistan", "shortName": "PK", "code": "+92", "flag": "https://flagsapi.com/PK/flat/64.png" },
    { "country": "Palau", "shortName": "PW", "code": "+680", "flag": "https://flagsapi.com/PW/flat/64.png" },
    { "country": "Palestine", "shortName": "PS", "code": "+970", "flag": "https://flagsapi.com/PS/flat/64.png" },
    { "country": "Panama", "shortName": "PA", "code": "+507", "flag": "https://flagsapi.com/PA/flat/64.png" },
    { "country": "Papua New Guinea", "shortName": "PG", "code": "+675", "flag": "https://flagsapi.com/PG/flat/64.png" },
    { "country": "Paraguay", "shortName": "PY", "code": "+595", "flag": "https://flagsapi.com/PY/flat/64.png" },
    { "country": "Peru", "shortName": "PE", "code": "+51", "flag": "https://flagsapi.com/PE/flat/64.png" },
    { "country": "Philippines", "shortName": "PH", "code": "+63", "flag": "https://flagsapi.com/PH/flat/64.png" },
    { "country": "Poland", "shortName": "PL", "code": "+48", "flag": "https://flagsapi.com/PL/flat/64.png" },
    { "country": "Portugal", "shortName": "PT", "code": "+351", "flag": "https://flagsapi.com/PT/flat/64.png" },
    { "country": "Puerto Rico", "shortName": "PR", "code": "+1", "flag": "https://flagsapi.com/PR/flat/64.png" },
    { "country": "Qatar", "shortName": "QA", "code": "+974", "flag": "https://flagsapi.com/QA/flat/64.png" },
    { "country": "Republic of the Congo", "shortName": "CG", "code": "+242", "flag": "https://flagsapi.com/CG/flat/64.png" },
    { "country": "Reunion", "shortName": "RE", "code": "+262", "flag": "https://flagsapi.com/RE/flat/64.png" },
    { "country": "Romania", "shortName": "RO", "code": "+40", "flag": "https://flagsapi.com/RO/flat/64.png" },
    { "country": "Russia", "shortName": "RU", "code": "+7", "flag": "https://flagsapi.com/RU/flat/64.png" },
    { "country": "Rwanda", "shortName": "RW", "code": "+250", "flag": "https://flagsapi.com/RW/flat/64.png" },
    { "country": "Saint Barthelemy", "shortName": "BL", "code": "+590", "flag": "https://flagsapi.com/BL/flat/64.png" },
    { "country": "Saint Helena", "shortName": "SH", "code": "+290", "flag": "https://flagsapi.com/SH/flat/64.png" },
    { "country": "Saint Kitts and Nevis", "shortName": "KN", "code": "+1", "flag": "https://flagsapi.com/KN/flat/64.png" },
    { "country": "Saint Lucia", "shortName": "LC", "code": "+1", "flag": "https://flagsapi.com/LC/flat/64.png" },
    { "country": "Saint Martin", "shortName": "MF", "code": "+590", "flag": "https://flagsapi.com/MF/flat/64.png" },
    { "country": "Saint Pierre and Miquelon", "shortName": "PM", "code": "+508", "flag": "https://flagsapi.com/PM/flat/64.png" },
    { "country": "Saint Vincent and the Grenadines", "shortName": "VC", "code": "+1", "flag": "https://flagsapi.com/VC/flat/64.png" },
    { "country": "Samoa", "shortName": "WS", "code": "+685", "flag": "https://flagsapi.com/WS/flat/64.png" },
    { "country": "San Marino", "shortName": "SM", "code": "+378", "flag": "https://flagsapi.com/SM/flat/64.png" },
    { "country": "Sao Tome and Principe", "shortName": "ST", "code": "+239", "flag": "https://flagsapi.com/ST/flat/64.png" },
    { "country": "Saudi Arabia", "shortName": "SA", "code": "+966", "flag": "https://flagsapi.com/SA/flat/64.png" },
    { "country": "Senegal", "shortName": "SN", "code": "+221", "flag": "https://flagsapi.com/SN/flat/64.png" },
    { "country": "Serbia", "shortName": "RS", "code": "+381", "flag": "https://flagsapi.com/RS/flat/64.png" },
    { "country": "Seychelles", "shortName": "SC", "code": "+248", "flag": "https://flagsapi.com/SC/flat/64.png" },
    { "country": "Sierra Leone", "shortName": "SL", "code": "+232", "flag": "https://flagsapi.com/SL/flat/64.png" },
    { "country": "Singapore", "shortName": "SG", "code": "+65", "flag": "https://flagsapi.com/SG/flat/64.png" },
    { "country": "Sint Maarten", "shortName": "SX", "code": "+1", "flag": "https://flagsapi.com/SX/flat/64.png" },
    { "country": "Slovakia", "shortName": "SK", "code": "+421", "flag": "https://flagsapi.com/SK/flat/64.png" },
    { "country": "Slovenia", "shortName": "SI", "code": "+386", "flag": "https://flagsapi.com/SI/flat/64.png" },
    { "country": "Solomon Islands", "shortName": "SB", "code": "+677", "flag": "https://flagsapi.com/SB/flat/64.png" },
    { "country": "Somalia", "shortName": "SO", "code": "+252", "flag": "https://flagsapi.com/SO/flat/64.png" },
    { "country": "South Africa", "shortName": "ZA", "code": "+27", "flag": "https://flagsapi.com/ZA/flat/64.png" },
    { "country": "South Korea", "shortName": "KR", "code": "+82", "flag": "https://flagsapi.com/KR/flat/64.png" },
    { "country": "South Sudan", "shortName": "SS", "code": "+211", "flag": "https://flagsapi.com/SS/flat/64.png" },
    { "country": "Spain", "shortName": "ES", "code": "+34", "flag": "https://flagsapi.com/ES/flat/64.png" },
    { "country": "Sri Lanka", "shortName": "LK", "code": "+94", "flag": "https://flagsapi.com/LK/flat/64.png" },
    { "country": "Sudan", "shortName": "SD", "code": "+249", "flag": "https://flagsapi.com/SD/flat/64.png" },
    { "country": "Suriname", "shortName": "SR", "code": "+597", "flag": "https://flagsapi.com/SR/flat/64.png" },
    { "country": "Svalbard and Jan Mayen", "shortName": "SJ", "code": "+47", "flag": "https://flagsapi.com/SJ/flat/64.png" },
    { "country": "Sweden", "shortName": "SE", "code": "+46", "flag": "https://flagsapi.com/SE/flat/64.png" },
    { "country": "Switzerland", "shortName": "CH", "code": "+41", "flag": "https://flagsapi.com/CH/flat/64.png" },
    { "country": "Syria", "shortName": "SY", "code": "+963", "flag": "https://flagsapi.com/SY/flat/64.png" },
    { "country": "Taiwan", "shortName": "TW", "code": "+886", "flag": "https://flagsapi.com/TW/flat/64.png" },
    { "country": "Tajikistan", "shortName": "TJ", "code": "+992", "flag": "https://flagsapi.com/TJ/flat/64.png" },
    { "country": "Tanzania", "shortName": "TZ", "code": "+255", "flag": "https://flagsapi.com/TZ/flat/64.png" },
    { "country": "Thailand", "shortName": "TH", "code": "+66", "flag": "https://flagsapi.com/TH/flat/64.png" },
    { "country": "Togo", "shortName": "TG", "code": "+228", "flag": "https://flagsapi.com/TG/flat/64.png" },
    { "country": "Tokelau", "shortName": "TK", "code": "+690", "flag": "https://flagsapi.com/TK/flat/64.png" },
    { "country": "Tonga", "shortName": "TO", "code": "+676", "flag": "https://flagsapi.com/TO/flat/64.png" },
    { "country": "Trinidad and Tobago", "shortName": "TT", "code": "+1", "flag": "https://flagsapi.com/TT/flat/64.png" },
    { "country": "Tunisia", "shortName": "TN", "code": "+216", "flag": "https://flagsapi.com/TN/flat/64.png" },
    { "country": "Turkey", "shortName": "TR", "code": "+90", "flag": "https://flagsapi.com/TR/flat/64.png" },
    { "country": "Turkmenistan", "shortName": "TM", "code": "+993", "flag": "https://flagsapi.com/TM/flat/64.png" },
    { "country": "Turks and Caicos Islands", "shortName": "TC", "code": "+1", "flag": "https://flagsapi.com/TC/flat/64.png" },
    { "country": "Tuvalu", "shortName": "TV", "code": "+688", "flag": "https://flagsapi.com/TV/flat/64.png" },
    { "country": "Uganda", "shortName": "UG", "code": "+256", "flag": "https://flagsapi.com/UG/flat/64.png" },
    { "country": "Ukraine", "shortName": "UA", "code": "+380", "flag": "https://flagsapi.com/UA/flat/64.png" },
    { "country": "United Arab Emirates", "shortName": "AE", "code": "+971", "flag": "https://flagsapi.com/AE/flat/64.png" },
    { "country": "United Kingdom", "shortName": "GB", "code": "+44", "flag": "https://flagsapi.com/GB/flat/64.png" },
    { "country": "United States", "shortName": "US", "code": "+1", "flag": "https://flagsapi.com/US/flat/64.png" },
    { "country": "Uruguay", "shortName": "UY", "code": "+598", "flag": "https://flagsapi.com/UY/flat/64.png" },
    { "country": "US Virgin Islands", "shortName": "VI", "code": "+1", "flag": "https://flagsapi.com/VI/flat/64.png" },
    { "country": "Uzbekistan", "shortName": "UZ", "code": "+998", "flag": "https://flagsapi.com/UZ/flat/64.png" },
    { "country": "Vanuatu", "shortName": "VU", "code": "+678", "flag": "https://flagsapi.com/VU/flat/64.png" },
    { "country": "Vatican City", "shortName": "VA", "code": "+379", "flag": "https://flagsapi.com/VA/flat/64.png" },
    { "country": "Venezuela", "shortName": "VE", "code": "+58", "flag": "https://flagsapi.com/VE/flat/64.png" },
    { "country": "Vietnam", "shortName": "VN", "code": "+84", "flag": "https://flagsapi.com/VN/flat/64.png" },
    { "country": "Wallis and Futuna", "shortName": "WF", "code": "+681", "flag": "https://flagsapi.com/WF/flat/64.png" },
    { "country": "Western Sahara", "shortName": "EH", "code": "+212", "flag": "https://flagsapi.com/EH/flat/64.png" },
    { "country": "Yemen", "shortName": "YE", "code": "+967", "flag": "https://flagsapi.com/YE/flat/64.png" },
    { "country": "Zambia", "shortName": "ZM", "code": "+260", "flag": "https://flagsapi.com/ZM/flat/64.png" },
    { "country": "Zimbabwe", "shortName": "ZW", "code": "+263", "flag": "https://flagsapi.com/ZW/flat/64.png" }
  ];

  const CountryCodeSelector = ({
    onSelectionChange,
    defaultValue = "ZW",
    isDisable = false,
  }: CountryCodeSelectorProps) => {
    // Priority order: GB and ZW on top, others A→Z by shortName
    const sortedCountries = useMemo(() => {
      const priority = ["GB", "ZW"];
      const top = countriesData.filter((c) => priority.includes(c.shortName));
      const rest = countriesData
        .filter((c) => !priority.includes(c.shortName))
        .sort((a, b) => a.shortName.localeCompare(b.shortName));
      return [...top, ...rest];
    }, []);

    // Convert defaultValue (dial code or shortName) to shortName
    const getShortNameFromDefault = (value?: string): string => {
      if (!value) return "ZW";
      // Check if it's a dial code (starts with +)
      if (value.startsWith("+")) {
        const country = sortedCountries.find((c) => c.code === value);
        return country?.shortName || "ZW";
      }
      // Otherwise assume it's a shortName
      const country = sortedCountries.find((c) => c.shortName === value);
      return country?.shortName || "ZW";
    };

    const [selectedCode, setSelectedCode] = useState<string>(() => getShortNameFromDefault(defaultValue)); // stores shortName (e.g. "UK")
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState("");

    const filteredCountries = useMemo(() => {
      const q = search.trim().toLowerCase();
      if (!q) return sortedCountries;
      return sortedCountries.filter(
        (c) =>
          c.country.toLowerCase().includes(q) ||
          c.shortName.toLowerCase().includes(q) ||
          c.code.replace("+", "").includes(q.replace("+", ""))
      );
    }, [search, sortedCountries]);

    const selectedCountry = useMemo(
      () => sortedCountries.find((c) => c.shortName === selectedCode),
      [sortedCountries, selectedCode]
    );

    // Update selectedCode and send dial code when defaultValue changes
    useEffect(() => {
      const shortName = getShortNameFromDefault(defaultValue);
      setSelectedCode(shortName);
      const country = sortedCountries.find((c) => c.shortName === shortName);
      console.log("country", country);
      
      if (country) {
        onSelectionChange(country.shortName);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultValue, sortedCountries]);
  
    // When user picks a country
    const handleSelectionChange = (shortName: string, dialCode: string) => {
      setSelectedCode(shortName);
      setIsOpen(false);
      setSearch("");
      onSelectionChange(dialCode); // emit "+44", "+263", etc.
    };
  
    return (
      <div className="relative w-full max-w-xs">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          disabled={isDisable}
          className="appearance-none w-full lg:p-[20px] md:p-[15px] p-[10px] border border-[#B2B2B2] bg-[#E9E9E9] rounded-[10px] focus:outline-none lg:h-[66px] md:h-[58px] sm:h-[50px] lg:text-[18px] md:text-[16px] text-[15px] cursor-pointer"
        >
          <span className="flex items-center justify-between w-full">
            <span className="flex items-center gap-2">
              {selectedCountry && (
                <Image
                  src={selectedCountry.flag}
                  width={30}
                  height={20}
                  alt={selectedCountry.code}
                />
              )}
              <span className="font-mono text-sm">
                {selectedCountry?.shortName ?? selectedCode}
              </span>
            </span>
            <ChevronDown
              className={`ml-2 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
              size={20}
              aria-hidden="true"
            />
          </span>
        </button>
  
        {isOpen && (
          <div className="absolute z-50 w-[250px] min-w-[200px] mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-80 overflow-auto">
            <div className="sticky top-0 bg-white z-10 px-2 py-2 border-b border-gray-200">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search country or code"
                className="w-full px-2 py-1 border border-gray-300 rounded focus:outline-none text-sm"
                autoFocus
              />
            </div>
  
            {filteredCountries.length === 0 ? (
              <div className="px-4 py-4 text-gray-500 text-center text-sm">
                No results found
              </div>
            ) : (
              filteredCountries.map((c, index) => (
                <button
                  key={`${c.shortName}-${index}`}
                  type="button"
                  onClick={() => handleSelectionChange(c.shortName, c.shortName)}
                  className={`w-full px-4 py-2 text-left hover:bg-blue-50 flex items-center ${
                    c.shortName === selectedCode ? "bg-blue-100 text-blue-900" : "text-gray-900"
                  } ${index < 2 && !search ? "border-b border-gray-200 bg-yellow-50" : ""}`}
                >
                  <span className="flex items-center gap-2">
                    <Image src={c.flag} width={30} height={20} alt={c.code} />
                    <span className="font-mono text-sm w-24 flex-shrink-0">{c.shortName}</span>
                    <span className="text-xs text-gray-500 ml-2">{c.country}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    );
  };
  
  export default CountryCodeSelector;
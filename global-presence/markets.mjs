// Approximate market marker coordinates (not verified street addresses).
export const markets = [
  {
    "region": "Southern Africa",
    "country": "Angola",
    "lat": -12,
    "lon": 18,
    "status": "Exploratory",
    "code": "AGO"
  },
  {
    "region": "Asia-Pacific",
    "country": "Australia",
    "website": "https://skunkworksau.com/",
    "lat": -25,
    "lon": 134,
    "status": "Commercial engagement",
    "code": "AUS"
  },
  {
    "region": "Southern Africa",
    "country": "Botswana",
    "lat": -22,
    "lon": 24,
    "status": "Development",
    "code": "BWA"
  },
  {
    "region": "Central and West Africa",
    "country": "Cameroon",
    "lat": 6,
    "lon": 12,
    "status": "Regional representation",
    "code": "CMR"
  },
  {
    "region": "North America",
    "country": "Canada",
    "lat": 56,
    "lon": -106,
    "status": "Exploratory",
    "code": "CAN"
  },
  {
    "region": "Central and West Africa",
    "country": "Côte d’Ivoire",
    "lat": 7,
    "lon": -5,
    "status": "Development",
    "code": "CIV"
  },
  {
    "region": "Southern Africa",
    "country": "Eswatini",
    "website": "https://skunkworkssz.com/",
    "lat": -26,
    "lon": 31,
    "status": "Development",
    "code": "SWZ"
  },
  {
    "region": "Central and West Africa",
    "country": "Gabon",
    "lat": 0,
    "lon": 12,
    "status": "Exploratory",
    "code": "GAB"
  },
  {
    "region": "Central and West Africa",
    "country": "Ghana",
    "lat": 8,
    "lon": -1,
    "status": "Exploratory",
    "code": "GHA"
  },
  {
    "region": "Middle East",
    "country": "Israel",
    "lat": 31,
    "lon": 35,
    "status": "Exploratory",
    "code": "ISR"
  },
  {
    "region": "East Africa",
    "country": "Kenya",
    "lat": 0,
    "lon": 38,
    "status": "Exploratory",
    "code": "KEN"
  },
  {
    "region": "Southern Africa",
    "country": "Lesotho",
    "lat": -29,
    "lon": 28,
    "status": "Exploratory",
    "code": "LSO"
  },
  {
    "region": "East Africa",
    "country": "Madagascar",
    "lat": -19,
    "lon": 47,
    "status": "Exploratory",
    "code": "MDG"
  },
  {
    "region": "Southern Africa",
    "country": "Malawi",
    "website": "https://skunkworks.mw/",
    "lat": -13,
    "lon": 34,
    "status": "Commercial engagement",
    "code": "MWI"
  },
  {
    "region": "North America",
    "country": "Mexico",
    "lat": 23,
    "lon": -102,
    "status": "Development",
    "code": "MEX"
  },
  {
    "region": "North Africa",
    "country": "Morocco",
    "lat": 32,
    "lon": -6,
    "status": "Exploratory",
    "code": "MAR"
  },
  {
    "region": "Southern Africa",
    "country": "Mozambique",
    "lat": -18,
    "lon": 35,
    "status": "Development",
    "code": "MOZ"
  },
  {
    "region": "Southern Africa",
    "country": "Namibia",
    "lat": -22,
    "lon": 17,
    "status": "Development",
    "code": "NAM",
    "website": "https://www.skunkworksna.com/"
  },
  {
    "region": "Central and West Africa",
    "country": "Nigeria",
    "lat": 9,
    "lon": 8,
    "status": "Commercial engagement",
    "code": "NGA"
  },
  {
    "region": "Europe",
    "country": "Portugal",
    "website": "https://skunkworks.pt/",
    "lat": 39,
    "lon": -8,
    "status": "Development",
    "code": "PRT"
  },
  {
    "region": "Middle East",
    "country": "Qatar",
    "website": "https://skunkworksqatar.com/",
    "lat": 25,
    "lon": 51,
    "status": "Commercial engagement",
    "code": "QAT"
  },
  {
    "region": "Central and West Africa",
    "country": "Republic of the Congo",
    "lat": -1,
    "lon": 15,
    "status": "Exploratory",
    "code": "COG"
  },
  {
    "region": "East Africa",
    "country": "Rwanda",
    "lat": -2,
    "lon": 30,
    "status": "Development",
    "code": "RWA"
  },
  {
    "region": "Central and West Africa",
    "country": "Senegal",
    "lat": 14,
    "lon": -14,
    "status": "Development",
    "code": "SEN"
  },
  {
    "region": "Southern Africa",
    "country": "South Africa",
    "website": "https://www.skunkworks.africa/",
    "lat": -26,
    "lon": 28,
    "status": "Head office",
    "code": "ZAF"
  },
  {
    "region": "East Africa",
    "country": "Tanzania",
    "lat": -6,
    "lon": 35,
    "status": "Exploratory",
    "code": "TZA"
  },
  {
    "region": "East Africa",
    "country": "Uganda",
    "lat": 1,
    "lon": 32,
    "status": "Exploratory",
    "code": "UGA"
  },
  {
    "region": "Middle East",
    "country": "United Arab Emirates",
    "lat": 24,
    "lon": 54,
    "status": "Exploratory",
    "code": "ARE"
  },
  {
    "region": "North America",
    "country": "United States",
    "website": "https://skunkworksus.com/",
    "lat": 39,
    "lon": -98,
    "status": "Development",
    "code": "USA"
  },
  {
    "region": "Southern Africa",
    "country": "Zambia",
    "lat": -14,
    "lon": 28,
    "status": "Development",
    "code": "ZMB"
  },
  {
    "region": "Southern Africa",
    "country": "Zimbabwe",
    "lat": -19,
    "lon": 30,
    "status": "Commercial engagement",
    "code": "ZWE"
  }
];

// The published central sales mailbox is the only supported destination.
// Never accept a recipient, subject or body from URL parameters or user input.
export function marketEnquiryHref(code) {
  const market = markets.find(m => m.code === code);
  if (!market) return null;
  const subject = 'Market enquiry — ' + market.country + ' (' + market.code + ')';
  const body = 'Market: ' + market.country + ' (' + market.code + ')\r\nRegion: ' + market.region + '\r\n\r\nRequirements:\r\n';
  return 'mailto:sales@skunkworks.africa?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

// Handoff to the existing preview; a market is context, not programme eligibility.
export function resellerPreviewHref(code) {
  const market = markets.find(m => m.code === code);
  return market ? '/resellers/?market=' + market.code : null;
}

// Comparison is a bounded, ordered shortlist of public planning-register markets.
export const MAX_COMPARISON_MARKETS = 3;
export function comparisonMarkets(codes) {
  if (!Array.isArray(codes)) return [];
  const result = [], seen = new Set();
  for (const code of codes) {
    const market = markets.find(m => m.code === code);
    if (!market || seen.has(code)) continue;
    seen.add(code);
    result.push(market);
    if (result.length === MAX_COMPARISON_MARKETS) break;
  }
  return result;
}

// Published capability routes, not a country-level service availability register.
export const serviceTopics = Object.freeze([
  Object.freeze({"id":"training","label":"Training and certification","href":"https://www.skunkworksacademy.com/"}),
  Object.freeze({"id":"licensing","label":"Software licensing","href":"/licensing/"}),
  Object.freeze({"id":"cloud","label":"Cloud and Microsoft 365","href":"/cloud-assessment/"}),
  Object.freeze({"id":"automation","label":"AI and automation","href":"https://store.skunkworks.africa/collections/ai-and-automation-solutions"}),
  Object.freeze({"id":"security","label":"Cybersecurity","href":"https://store.skunkworks.africa/collections/cybersecurity-solutions"}),
  Object.freeze({"id":"business","label":"Business solutions","href":"/business-in-a-box/"}),
  Object.freeze({"id":"consulting","label":"Technology consulting","href":"/#services"})
]);
export function serviceEnquiryHref(code, topicId) {
  const market = markets.find(m => m.code === code);
  const topic = serviceTopics.find(t => t.id === topicId);
  if (!market || !topic) return null;
  const subject = 'Service enquiry — ' + topic.label + ' — ' + market.country + ' (' + market.code + ')';
  const body = 'Market: ' + market.country + ' (' + market.code + ')\r\nRegion: ' + market.region + '\r\nService interest: ' + topic.label + '\r\n\r\nRequirements:\r\n';
  return 'mailto:sales@skunkworks.africa?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

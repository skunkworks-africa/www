import {markets} from '../global-presence/markets.mjs';

// The public directory uses ISO alpha-3 codes; the applicant contract uses alpha-2.
// This only supplies editable context, never programme eligibility or approval.
const countryCodes=Object.freeze({
  ZAF:'ZA',NAM:'NA',BWA:'BW',ZWE:'ZW',MOZ:'MZ',MWI:'MW',AGO:'AO',ZMB:'ZM',SWZ:'SZ',LSO:'LS',
  CMR:'CM',NGA:'NG',GHA:'GH',CIV:'CI',SEN:'SN',GAB:'GA',COG:'CG',RWA:'RW',UGA:'UG',KEN:'KE',
  TZA:'TZ',MDG:'MG',MAR:'MA',PRT:'PT',QAT:'QA',ARE:'AE',ISR:'IL',USA:'US',MEX:'MX',CAN:'CA',AUS:'AU'
});
const contexts=markets.filter(market=>Object.hasOwn(countryCodes,market.code))
  .map(market=>Object.freeze({...market,countryCode:countryCodes[market.code]}));
const byMarket=new Map(contexts.map(market=>[market.code,market]));
const byCountry=new Map(contexts.filter(market=>market.countryCode).map(market=>[market.countryCode,market]));

export function readResellerMarket(search){
  if(typeof search!=='string')return null;
  const values=new URLSearchParams(search).getAll('market');
  if(values.length!==1||!/^[a-z]{3}$/i.test(values[0]))return null;
  return byMarket.get(values[0].toUpperCase())||null;
}

export function resellerMarketForCountry(country){
  if(typeof country!=='string'||!/^[a-z]{2}$/i.test(country))return null;
  return byCountry.get(country.toUpperCase())||null;
}

export function resellerEnquiryHref(country){
  const market=resellerMarketForCountry(country);
  if(!market)return 'mailto:sales@skunkworks.africa';
  const subject='Reseller programme enquiry — '+market.country+' ('+market.code+')';
  const body='Market: '+market.country+' ('+market.code+')\r\nCountry code: '+market.countryCode+
    '\r\nRegion: '+market.region+'\r\n\r\nReseller programme enquiry:\r\n';
  return 'mailto:sales@skunkworks.africa?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
}

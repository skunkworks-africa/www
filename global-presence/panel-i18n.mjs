// Panel-only translation catalogue. English remains the canonical document and enquiry language.
export const panelLocales = Object.freeze(["en-ZA","fr","pt-PT"]);
const messages = Object.freeze({
  "language": Object.freeze(["Panel language","Langue des panneaux","Idioma dos painéis"]),
  "note": Object.freeze(["Services and comparison only; the map, directory and email drafts remain in English.","Services et comparaison uniquement ; la carte, l’annuaire et les brouillons d’e-mails restent en anglais.","Apenas serviços e comparação; o mapa, o diretório e os rascunhos de e-mail permanecem em inglês."]),
  "serviceTitle": Object.freeze(["Explore Skunkworks services","Découvrir les services de Skunkworks","Explorar os serviços da Skunkworks"]),
  "serviceHelp": Object.freeze(["Explore our published capabilities. Country-specific availability, licensing and delivery are subject to confirmation.","Découvrez nos services présentés. La disponibilité, les licences et les modalités de prestation par pays sont à confirmer.","Explore as nossas capacidades publicadas. A disponibilidade, o licenciamento e a prestação em cada país estão sujeitos a confirmação."]),
  "serviceInterest": Object.freeze(["Service interest","Service souhaité","Serviço pretendido"]),
  "chooseService": Object.freeze(["Choose a service","Choisir un service","Escolher um serviço"]),
  "serviceEmpty": Object.freeze(["Select a market and service to prepare an enquiry.","Sélectionnez un marché et un service pour préparer une demande.","Selecione um mercado e um serviço para preparar um pedido."]),
  "serviceContext": Object.freeze(["Enquire about {topic} in {country}. Availability to be confirmed.","Demande concernant {topic} pour le marché suivant : {country}. Disponibilité à confirmer.","Pedido sobre {topic} para o mercado seguinte: {country}. Disponibilidade a confirmar."]),
  "prepare": Object.freeze(["Prepare email enquiry","Préparer une demande par e-mail","Preparar pedido por e-mail"]),
  "comparisonTitle": Object.freeze(["Compare markets","Comparer les marchés","Comparar mercados"]),
  "comparisonHelp": Object.freeze(["Compare up to three markets by region and relationship status. Listings are indicative, not confirmed local offices or service availability.","Comparez jusqu’à trois marchés par région et statut de la relation. Les informations sont indicatives et ne confirment ni bureaux locaux ni disponibilité des services.","Compare até três mercados por região e estado da relação. As informações são indicativas e não confirmam escritórios locais nem a disponibilidade de serviços."]),
  "chooseMarket": Object.freeze(["Choose a market","Choisir un marché","Escolher um mercado"]),
  "selectCountry": Object.freeze(["Select a country","Sélectionner un pays","Selecionar um país"]),
  "addMarket": Object.freeze(["Add market","Ajouter un marché","Adicionar mercado"]),
  "clearComparison": Object.freeze(["Clear comparison","Effacer la comparaison","Limpar comparação"]),
  "addSelected": Object.freeze(["Add to comparison","Ajouter à la comparaison","Adicionar à comparação"]),
  "count": Object.freeze(["{count} of {max} markets selected.","{count} marché(s) sélectionné(s) sur {max}.","{count} de {max} mercados selecionados."]),
  "full": Object.freeze([" Remove a market to add another."," Retirez un marché pour en ajouter un autre."," Remova um mercado para adicionar outro."]),
  "comparedMarkets": Object.freeze(["Compared markets","Marchés comparés","Mercados comparados"]),
  "region": Object.freeze(["Region","Région","Região"]),
  "relationship": Object.freeze(["Relationship status","Statut de la relation","Estado da relação"]),
  "code": Object.freeze(["Market code","Code du marché","Código do mercado"]),
  "show": Object.freeze(["Show market","Afficher le marché","Mostrar mercado"]),
  "showLabel": Object.freeze(["Show {country} on the map or directory","Afficher {country} sur la carte ou dans l’annuaire","Mostrar {country} no mapa ou no diretório"]),
  "countryWebsite": Object.freeze(["Visit Skunkworks {country}","Visiter le site de Skunkworks {country}","Visitar o site da Skunkworks {country}"]),
  "email": Object.freeze(["Email sales","Contacter le service commercial","Contactar a equipa comercial"]),
  "emailLabel": Object.freeze(["Email sales about {country} from comparison","Contacter le service commercial au sujet de {country} depuis la comparaison","Contactar a equipa comercial sobre {country} a partir da comparação"]),
  "remove": Object.freeze(["Remove","Retirer","Remover"]),
  "removeLabel": Object.freeze(["Remove {country} from comparison","Retirer {country} de la comparaison","Remover {country} da comparação"]),
  "topic.training": Object.freeze(["Training and certification","Formation et certification","Formação e certificação"]),
  "topic.licensing": Object.freeze(["Software licensing","Licences logicielles","Licenciamento de software"]),
  "topic.cloud": Object.freeze(["Cloud and Microsoft 365","Cloud et Microsoft 365","Cloud e Microsoft 365"]),
  "topic.automation": Object.freeze(["AI and automation","IA et automatisation","IA e automatização"]),
  "topic.security": Object.freeze(["Cybersecurity","Cybersécurité","Cibersegurança"]),
  "topic.business": Object.freeze(["Business solutions","Solutions pour les entreprises","Soluções empresariais"]),
  "topic.consulting": Object.freeze(["Technology consulting","Conseil en technologies","Consultoria tecnológica"]),
  "region.Southern Africa": Object.freeze(["Southern Africa","Afrique australe","África Austral"]),
  "region.Central and West Africa": Object.freeze(["Central and West Africa","Afrique centrale et de l’Ouest","África Central e Ocidental"]),
  "region.East Africa": Object.freeze(["East Africa","Afrique de l’Est","África Oriental"]),
  "region.North Africa": Object.freeze(["North Africa","Afrique du Nord","Norte de África"]),
  "region.Europe": Object.freeze(["Europe","Europe","Europa"]),
  "region.Middle East": Object.freeze(["Middle East","Moyen-Orient","Médio Oriente"]),
  "region.North America": Object.freeze(["North America","Amérique du Nord","América do Norte"]),
  "region.Asia-Pacific": Object.freeze(["Asia-Pacific","Asie-Pacifique","Ásia-Pacífico"]),
  "status.Head office": Object.freeze(["Head office","Siège social","Sede"]),
  "status.Development": Object.freeze(["Development","Développement","Desenvolvimento"]),
  "status.Commercial engagement": Object.freeze(["Commercial engagement","Relations commerciales","Relações comerciais"]),
  "status.Exploratory": Object.freeze(["Exploratory","Exploratoire","Exploratório"]),
  "status.Regional representation": Object.freeze(["Regional representation","Représentation régionale","Representação regional"])
});
export function panelLocale(value) {
  return panelLocales.includes(value) ? value : 'en-ZA';
}
export function panelText(locale,key,values={}) {
  const entry=Object.hasOwn(messages,key)?messages[key]:null;
  const template=entry?.[panelLocales.indexOf(panelLocale(locale))]??entry?.[0]??key;
  return template.replace(/\{(\w+)\}/g,(match,name)=>Object.hasOwn(values,name)?String(values[name]):match);
}
export const panelMessageKeys=Object.freeze(Object.keys(messages));

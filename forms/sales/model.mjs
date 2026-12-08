// Source: Sales Agent Recruitment & Assessment Form (63 numbered items).
export const sections = [
  {
    "title": "Candidate information",
    "questions": [
      {
        "id": "1",
        "label": "Full name",
        "type": "text",
        "options": [],
        "required": true
      },
      {
        "id": "2",
        "label": "Contact number",
        "type": "tel",
        "options": [],
        "required": true
      },
      {
        "id": "3",
        "label": "WhatsApp number",
        "type": "tel",
        "options": [],
        "required": false,
        "help": "Optional if you prefer to be contacted another way."
      },
      {
        "id": "4",
        "label": "Email address",
        "type": "email",
        "options": [],
        "required": true
      },
      {
        "id": "5",
        "label": "Province / city",
        "type": "text",
        "options": [],
        "required": true
      },
      {
        "id": "6",
        "label": "Nationality",
        "type": "text",
        "options": [],
        "required": false,
        "help": "Optional. Do not provide an ID or passport number."
      },
      {
        "id": "7",
        "label": "LinkedIn profile URL",
        "type": "url",
        "options": [],
        "required": false,
        "help": "Leave blank if you do not have a profile."
      }
    ]
  },
  {
    "title": "Education & employment",
    "questions": [
      {
        "id": "8",
        "label": "Highest qualification",
        "type": "single",
        "options": [
          "Grade 12 / Matric",
          "Certificate",
          "Diploma",
          "Degree",
          "Postgraduate Qualification",
          "Other"
        ],
        "required": true
      },
      {
        "id": "9",
        "label": "Current employment status",
        "type": "single",
        "options": [
          "Employed Full-Time",
          "Employed Part-Time",
          "Self-Employed",
          "Unemployed",
          "Student",
          "Other"
        ],
        "required": true
      },
      {
        "id": "10",
        "label": "Seeking a remote sales opportunity?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      }
    ]
  },
  {
    "title": "Sales experience",
    "questions": [
      {
        "id": "11",
        "label": "Do you have previous sales experience?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "12",
        "label": "Years of experience",
        "type": "single",
        "options": [
          "No Experience",
          "Less than 1 Year",
          "1–3 Years",
          "3–5 Years",
          "5+ Years"
        ],
        "required": true
      },
      {
        "id": "13",
        "label": "Industries worked in",
        "type": "multi",
        "options": [
          "Retail",
          "Technology",
          "Education",
          "Telecommunications",
          "E-Commerce",
          "Insurance",
          "FMCG",
          "Customer Service",
          "Other",
          "None / not yet"
        ],
        "required": true
      },
      {
        "id": "14",
        "label": "Have you worked with sales targets or KPIs?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "15",
        "label": "Describe the largest sale or deal you have personally closed.",
        "type": "long",
        "options": [],
        "required": true,
        "help": "If you have no sales experience, explain a relevant transferable skill. Do not include customer names or confidential deal details."
      }
    ]
  },
  {
    "title": "Shopify & e-commerce",
    "questions": [
      {
        "id": "16",
        "label": "Do you have Shopify experience?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "17",
        "label": "Have you completed Shopify training or certification?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "18",
        "label": "Shopify skill level",
        "type": "single",
        "options": [
          "None / not yet",
          "Beginner",
          "Intermediate",
          "Advanced",
          "Expert"
        ],
        "required": true
      },
      {
        "id": "19",
        "label": "Shopify functions performed",
        "type": "multi",
        "options": [
          "Product Uploads",
          "Product Listings",
          "Product Descriptions",
          "Inventory Management",
          "Collections & Categories",
          "Orders",
          "Returns & Refunds",
          "Customer Support",
          "Analytics & Reporting",
          "SEO Optimisation",
          "Store Setup",
          "Theme Customisation",
          "Email Marketing",
          "Social Media Integration",
          "None / not yet"
        ],
        "required": true
      },
      {
        "id": "20",
        "label": "Have you managed a live Shopify store?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "21",
        "label": "Describe your Shopify experience.",
        "type": "long",
        "options": [],
        "required": true,
        "help": "If none, explain what you would like to learn."
      },
      {
        "id": "22",
        "label": "A client wants to launch an online store within two weeks. What steps would you recommend to ensure a successful launch?",
        "type": "long",
        "options": [],
        "required": true
      }
    ]
  },
  {
    "title": "Social selling & LinkedIn",
    "questions": [
      {
        "id": "23",
        "label": "Platforms you actively use",
        "type": "multi",
        "options": [
          "Facebook",
          "Instagram",
          "TikTok",
          "LinkedIn",
          "X (Twitter)",
          "YouTube",
          "WhatsApp Business",
          "Telegram",
          "None / not yet"
        ],
        "required": true
      },
      {
        "id": "24",
        "label": "Have you used social media for:",
        "type": "multi",
        "options": [
          "Marketing",
          "Sales",
          "Lead Generation",
          "Community Building",
          "Customer Service",
          "None / not yet"
        ],
        "required": true
      },
      {
        "id": "25",
        "label": "Have you managed business social media accounts?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "26",
        "label": "Social media experience level",
        "type": "single",
        "options": [
          "None / not yet",
          "Beginner",
          "Intermediate",
          "Advanced",
          "Expert"
        ],
        "required": true
      },
      {
        "id": "27",
        "label": "Do you have an active LinkedIn profile?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "28",
        "label": "Used LinkedIn for",
        "type": "multi",
        "options": [
          "Lead Generation",
          "Prospecting",
          "Networking",
          "Business Development",
          "Personal Branding",
          "Recruitment",
          "Content Creation",
          "Sales Outreach",
          "None / not yet"
        ],
        "required": true
      },
      {
        "id": "29",
        "label": "LinkedIn knowledge",
        "type": "single",
        "options": [
          "None / not yet",
          "Beginner",
          "Intermediate",
          "Advanced",
          "Expert"
        ],
        "required": true
      },
      {
        "id": "30",
        "label": "How would you generate 20 qualified business leads within five days?",
        "type": "long",
        "options": [],
        "required": true
      }
    ]
  },
  {
    "title": "Availability & remote readiness",
    "questions": [
      {
        "id": "31",
        "label": "How interested are you in joining Skunkworks Africa?",
        "type": "single",
        "options": [
          "Very Interested",
          "Interested",
          "Somewhat interested",
          "Exploring Opportunities"
        ],
        "required": true
      },
      {
        "id": "32",
        "label": "Start date",
        "type": "single",
        "options": [
          "Immediately",
          "Within 1 Week",
          "Within 2 Weeks",
          "Within 1 Month",
          "Later / to discuss"
        ],
        "required": true
      },
      {
        "id": "33",
        "label": "Hours available per week",
        "type": "single",
        "options": [
          "Less than 10 Hours",
          "10–20 Hours",
          "20–30 Hours",
          "30–40 Hours",
          "More than 40 Hours"
        ],
        "required": true
      },
      {
        "id": "34",
        "label": "Hours available per day",
        "type": "single",
        "options": [
          "1–2 Hours",
          "3–4 Hours",
          "5–6 Hours",
          "7–8 Hours",
          "More than 8 Hours"
        ],
        "required": true
      },
      {
        "id": "35",
        "label": "Days available",
        "type": "multi",
        "options": [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday"
        ],
        "required": true
      },
      {
        "id": "36",
        "label": "Remote work resources",
        "type": "matrix",
        "options": [
          "Smartphone",
          "Laptop",
          "Desktop Computer",
          "Reliable Internet / Wi-Fi",
          "Backup Internet Connection",
          "Professional Workspace",
          "Microsoft Teams Access",
          "Professional Email Address",
          "Headset / Earphones for Calls"
        ],
        "required": true
      }
    ]
  },
  {
    "title": "Sales readiness assessment",
    "questions": [
      {
        "id": "37",
        "label": "Objection handling — A customer says: “I like the product, but it seems too expensive.” How would you respond?",
        "type": "long",
        "options": [],
        "required": true
      },
      {
        "id": "38",
        "label": "Prospecting — How would you generate your first 10 sales opportunities during your first month?",
        "type": "long",
        "options": [],
        "required": true
      },
      {
        "id": "39",
        "label": "Follow-up — A prospect has ignored your last three messages. What would you do next?",
        "type": "long",
        "options": [],
        "required": true
      }
    ]
  },
  {
    "title": "Candidate value proposition",
    "questions": [
      {
        "id": "40",
        "label": "What value will you bring to Skunkworks Africa?",
        "type": "long",
        "options": [],
        "required": true
      },
      {
        "id": "41",
        "label": "Key strengths",
        "type": "multi",
        "options": [
          "Communication",
          "Relationship Building",
          "Customer Service",
          "Negotiation",
          "Prospecting",
          "Sales Closing",
          "Leadership",
          "Time Management",
          "Problem Solving",
          "Shopify",
          "E-Commerce",
          "Digital Marketing",
          "Social Media Marketing",
          "Business Development",
          "Technical Skills",
          "Other"
        ],
        "required": true
      },
      {
        "id": "42",
        "label": "What makes you stand out from other candidates?",
        "type": "long",
        "options": [],
        "required": true
      },
      {
        "id": "43",
        "label": "What would your first 90-day contribution plan look like?",
        "type": "long",
        "options": [],
        "required": true
      }
    ]
  },
  {
    "title": "Culture & team fit",
    "questions": [
      {
        "id": "44",
        "label": "Which values best describe you?",
        "type": "multi",
        "options": [
          "Integrity",
          "Accountability",
          "Innovation",
          "Adaptability",
          "Teamwork",
          "Customer Focus",
          "Continuous Learning",
          "Leadership"
        ],
        "required": true
      },
      {
        "id": "45",
        "label": "Describe a time you helped a team succeed.",
        "type": "long",
        "options": [],
        "required": true
      },
      {
        "id": "46",
        "label": "Describe a challenge you overcame.",
        "type": "long",
        "options": [],
        "required": true
      }
    ]
  },
  {
    "title": "AI & technology readiness",
    "questions": [
      {
        "id": "47",
        "label": "Which AI tools have you used?",
        "type": "multi",
        "options": [
          "ChatGPT",
          "Microsoft Copilot",
          "Gemini",
          "Claude",
          "Other",
          "None / not yet"
        ],
        "required": true
      },
      {
        "id": "48",
        "label": "Have you used AI to improve productivity, sales or marketing?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "49",
        "label": "If yes, explain how you have used AI.",
        "type": "long",
        "options": [],
        "required": true,
        "when": [
          "48",
          "Yes"
        ]
      }
    ]
  },
  {
    "title": "Professional network",
    "questions": [
      {
        "id": "50",
        "label": "Do you have an existing professional network?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "51",
        "label": "Network type",
        "type": "multi",
        "options": [
          "Corporate",
          "Education",
          "IT",
          "Small Business",
          "Government",
          "LinkedIn",
          "Social Media Audience",
          "Community Network"
        ],
        "required": true,
        "when": [
          "50",
          "Yes"
        ]
      },
      {
        "id": "52",
        "label": "Estimated network size",
        "type": "single",
        "options": [
          "Less than 100",
          "100–500",
          "500–1,000",
          "1,000–5,000",
          "More than 5,000"
        ],
        "required": true,
        "when": [
          "50",
          "Yes"
        ]
      }
    ]
  },
  {
    "title": "Video & CV submission",
    "questions": [
      {
        "id": "53",
        "label": "Link to your two-minute introduction video",
        "type": "url",
        "options": [],
        "required": false,
        "help": "Cover your background, sales experience, Shopify experience, why you want to join Skunkworks Africa and the value you will bring. Use a restricted sharing link intended for recruitment reviewers; do not make the video public. If unavailable, leave blank."
      },
      {
        "id": "54",
        "label": "CV submission",
        "type": "single",
        "options": [
          "Emailed",
          "I will attach my CV to the application email"
        ],
        "required": true,
        "help": "Send your CV to info@skunkworks.africa with the subject Sales Agent Application - [Your Full Name]. Do not upload sensitive identity or banking documents."
      }
    ]
  },
  {
    "title": "Future development & Academy opportunities",
    "questions": [
      {
        "id": "55",
        "label": "Interested in future upskilling opportunities?",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": true
      },
      {
        "id": "56",
        "label": "Skills Development Assessment",
        "type": "link",
        "options": [],
        "required": false,
        "href": "https://forms.office.com/Pages/ResponsePage.aspx?id=5I0ul2Xjo0OZ7MhqDMJJ6EvS4P7oUe9GseHKwEZhfn9UMjJOVlNKR0xIM1pHOUM3N05IT0lSOTkyMS4u",
        "help": "Optional separate Microsoft Forms assessment. It opens in another tab; the form below does not transmit your answers there."
      },
      {
        "id": "57",
        "label": "Information technology interests",
        "type": "single",
        "options": [
          "AI",
          "Cybersecurity",
          "Cloud Computing",
          "Technical Support",
          "Data Analytics",
          "Software Development",
          "Business Analysis",
          "Not Interested"
        ],
        "required": true
      },
      {
        "id": "58",
        "label": "Academy opportunities",
        "type": "single",
        "options": [
          "Facilitator",
          "Trainer",
          "Assessor",
          "Moderator",
          "Student Support",
          "Mentorship",
          "Content Development",
          "Programme Coordination",
          "Not Interested"
        ],
        "required": true
      }
    ]
  },
  {
    "title": "Consent & declaration",
    "questions": [
      {
        "id": "59",
        "label": "I agree that Skunkworks Africa may use the information I choose to send to assess this sales agent application and contact me about it.",
        "type": "single",
        "options": [
          "I Consent",
          "I Do Not Consent"
        ],
        "required": true,
        "help": "You can stop without sending. If you do not consent, the application cannot be exported for this workflow."
      },
      {
        "id": "59-development",
        "label": "I separately agree to be contacted about future skills development, internships and Academy opportunities.",
        "type": "single",
        "options": [
          "Yes",
          "No"
        ],
        "required": false,
        "help": "Optional; leaving blank means no permission. This does not affect your application."
      },
      {
        "id": "60",
        "label": "I confirm that all information provided is accurate and truthful.",
        "type": "single",
        "options": [
          "Yes"
        ],
        "required": true
      },
      {
        "id": "61",
        "label": "Electronic signature (full name)",
        "type": "text",
        "options": [],
        "required": true
      },
      {
        "id": "62",
        "label": "Date",
        "type": "date",
        "options": [],
        "required": true
      },
      {
        "id": "63",
        "label": "How likely are you to recommend us to a friend or colleague?",
        "type": "single",
        "options": [
          "0",
          "1",
          "2",
          "3",
          "4",
          "5",
          "6",
          "7",
          "8",
          "9",
          "10"
        ],
        "required": false,
        "help": "0 = not at all likely; 10 = extremely likely. Optional feedback."
      }
    ]
  }
];
export const recipient = 'info@skunkworks.africa';
export const mailto = 'mailto:' + recipient + '?subject=Sales%20Agent%20Application';
export const exclusive = 'None / not yet';
export const active = (q, answers) => !q.when || answers[q.when[0]] === q.when[1];
const text = value => typeof value === 'string' ? value.trim() : '';
const hasOther = value => Array.isArray(value) ? value.includes('Other') : value === 'Other';
export function validateQuestion(q, answers) {
  if (!active(q, answers) || q.type === 'link') return '';
  const value = answers[q.id];
  if (q.type === 'matrix') return q.options.every(o => ['Yes','No'].includes(value?.[o])) ? '' : 'Answer Yes or No for every resource.';
  if (q.type === 'multi') {
    if (!Array.isArray(value) || !value.length) return q.required ? 'Choose at least one option.' : '';
    if (value.some(v => !q.options.includes(v)) || new Set(value).size !== value.length || (value.includes(exclusive) && value.length > 1)) return 'Choose valid options; None cannot be combined with another choice.';
  } else {
    const v = text(value);
    if (!v) return q.required ? 'Complete this field.' : '';
    if (q.type === 'single' && !q.options.includes(v)) return 'Choose a listed option.';
    if (q.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter a valid email address.';
    if (q.type === 'tel' && (!/^[+\d().\s-]+$/.test(v) || v.replace(/\D/g,'').length < 7 || v.replace(/\D/g,'').length > 15)) return 'Enter a valid contact number.';
    if (q.type === 'url') {
      try { const u = new URL(v); if (u.protocol !== 'https:' || u.username || u.password) throw Error(); }
      catch { return 'Enter a valid HTTPS link without embedded credentials.'; }
    }
    if (q.type === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0,10) !== v)) return 'Enter a valid date.';
    if (v.length > (q.type === 'long' ? 3000 : q.type === 'url' ? 2048 : 250)) return 'Your answer is too long.';
  }
  if (hasOther(value) && (!text(answers[q.id+'-other']) || text(answers[q.id+'-other']).length > 250)) return 'Specify Other (up to 250 characters).';
  if (q.id === '59' && value !== 'I Consent') return 'Consent is needed to proceed. You can leave without sending.';
  return '';
}
export function errorsFor(questions, answers) {
  return questions.map(q => ({id:q.id, message:validateQuestion(q,answers)})).filter(x => x.message);
}
export function buildSummary(answers) {
  if (errorsFor(sections.flatMap(s=>s.questions),answers).length) throw new Error('Application is incomplete.');
  const lines=['SKUNKWORKS AFRICA — Sales Agent Recruitment & Assessment','Applicant-reviewed application; not a receipt.',''];
  for (const s of sections) {
    lines.push(s.title.toUpperCase());
    for (const q of s.questions) {
      if (q.type === 'link' || !active(q,answers)) continue;
      const v=answers[q.id];
      const value=q.type==='matrix'?q.options.map(o=>o+': '+v[o]).join('; '):Array.isArray(v)?v.join('; '):text(v);
      lines.push(q.id+'. '+q.label, (value || (q.id==='59-development'?'No permission given':'Not provided'))+(hasOther(v)?' — Other: '+text(answers[q.id+'-other']):''),'');
    }
  }
  return lines.join('\n');
}

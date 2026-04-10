// Default field definitions with keyword patterns
const DEFAULT_FIELDS = [
  {
    id: "current_ctc",
    label: "Current CTC / Salary",
    value: "",
    type: "number",
    keywords: [
      "current ctc", "current salary", "current compensation",
      "present ctc", "present salary", "existing salary",
      "current package", "current annual", "current fixed",
      "ctc in inr", "salary in inr", "lpa current"
    ],
    placeholder: "e.g. 500000"
  },
  {
    id: "expected_ctc",
    label: "Expected CTC / Salary",
    value: "",
    type: "number",
    keywords: [
      "expected ctc", "expected salary", "expected compensation",
      "desired ctc", "desired salary", "expected package",
      "expected annual", "salary expectation", "expected fixed",
      "expected in inr", "expected lpa", "target ctc"
    ],
    placeholder: "e.g. 800000"
  },
  {
    id: "notice_period",
    label: "Notice Period (days)",
    value: "",
    type: "number",
    keywords: [
      "notice period", "notice in days", "serving notice",
      "joining time", "available in", "days to join",
      "availability", "when can you join", "start date",
      "notice days", "notice weeks"
    ],
    placeholder: "e.g. 30"
  },
  {
    id: "years_experience",
    label: "Total Years of Experience",
    value: "",
    type: "select",
    keywords: [
      "years of experience", "total experience", "years experience",
      "work experience", "professional experience", "industry experience",
      "total years", "experience in years", "yrs of exp"
    ],
    placeholder: "e.g. 3"
  },
  {
    id: "months_experience",
    label: "Additional Months of Experience",
    value: "",
    type: "select",
    keywords: [
      "months of experience", "additional months", "months experience",
      "extra months", "total months", "experience months"
    ],
    placeholder: "e.g. 6"
  },
  {
    id: "full_name",
    label: "Full Name",
    value: "",
    type: "text",
    keywords: [
      "full name", "your name", "candidate name",
      "applicant name", "name as per", "legal name"
    ],
    placeholder: "e.g. Ayush Kumar"
  },
  {
    id: "email",
    label: "Email Address",
    value: "",
    type: "text",
    keywords: [
      "email", "email address", "e-mail",
      "mail id", "email id", "contact email"
    ],
    placeholder: "e.g. you@email.com"
  },
  {
    id: "phone",
    label: "Phone Number",
    value: "",
    type: "text",
    keywords: [
      "phone", "mobile", "contact number", "phone number",
      "mobile number", "cell phone", "whatsapp", "contact"
    ],
    placeholder: "e.g. 9876543210"
  },
  {
    id: "city",
    label: "Current City / Location",
    value: "",
    type: "text",
    keywords: [
      "current city", "current location", "city", "location",
      "where do you live", "residing city", "hometown",
      "present location", "base location"
    ],
    placeholder: "e.g. Patna"
  },
  {
    id: "linkedin_url",
    label: "LinkedIn Profile URL",
    value: "",
    type: "text",
    keywords: [
      "linkedin", "linkedin url", "linkedin profile",
      "linkedin link", "social profile", "professional profile"
    ],
    placeholder: "e.g. https://linkedin.com/in/yourname"
  },
  {
    id: "github_url",
    label: "GitHub / Portfolio URL",
    value: "",
    type: "text",
    keywords: [
      "github", "portfolio", "github url", "portfolio url",
      "personal website", "work samples", "projects link",
      "code samples", "github profile"
    ],
    placeholder: "e.g. https://github.com/yourname"
  },
  {
    id: "highest_education",
    label: "Highest Education",
    value: "",
    type: "select",
    keywords: [
      "highest education", "education qualification", "degree",
      "highest qualification", "educational background",
      "academic qualification", "college degree"
    ],
    placeholder: "e.g. B.Tech"
  },
  {
    id: "college",
    label: "College / University",
    value: "",
    type: "text",
    keywords: [
      "college", "university", "institution", "school name",
      "alma mater", "graduated from", "institute name"
    ],
    placeholder: "e.g. IIT Patna"
  },
  {
    id: "graduation_year",
    label: "Graduation Year",
    value: "",
    type: "number",
    keywords: [
      "graduation year", "passing year", "year of graduation",
      "year of passing", "completed in", "batch year",
      "degree year", "course completion year"
    ],
    placeholder: "e.g. 2022"
  }
];

// Export for use in other scripts
if (typeof module !== 'undefined') module.exports = { DEFAULT_FIELDS };

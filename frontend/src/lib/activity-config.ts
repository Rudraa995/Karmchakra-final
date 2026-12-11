export type ActivityField = {
  name: string;
  label: string;
  help?: string;
  type: "text" | "number" | "select";
  placeholder?: string;
  options?: { value: string; label: string }[];
  min?: number;
  step?: number;
};

export type KarmaActivity = {
  id: string;
  name: string;
  icon: string;
  points: number;
  title: string;
  description: string;
  fields: ActivityField[];
};

export type ActivityDashboardConfig = {
  domain: string;
  kicker: string;
  title: string;
  description: string;
  activities: KarmaActivity[];
  navTitle?: string;
  backHref?: string;
  backLabel?: string;
};

const titleField = (placeholder: string): ActivityField => ({
  name: "title",
  label: "Activity Title",
  help: "Give this activity a short, clear name.",
  type: "text",
  placeholder,
});

export const ACTIVITY_DASHBOARDS: Record<string, ActivityDashboardConfig> = {
  arogya: {
    domain: "arogya",
    kicker: "AROGYA KARMA",
    title: "Arogya Karma Dashboard",
    navTitle: "Arogya",
    description: "Log health and life-saving seva, and let Karma AI verify your contribution.",
    activities: [
      {
        id: "health-awareness",
        name: "Health Awareness Drive",
        icon: "stethoscope",
        points: 80,
        title: "Health Awareness Drive",
        description: "Spread awareness about health, vaccination and wellbeing.",
        fields: [titleField("e.g. Vaccination awareness camp, Hygiene awareness for kids")],
      },
      {
        id: "fitness-session",
        name: "Fitness Session",
        icon: "lotus",
        points: 60,
        title: "Fitness Session",
        description: "Attend or organise fitness sessions like yoga, sports or gym.",
        fields: [
          titleField("e.g. Morning yoga session at the community park"),
          {
            name: "role",
            label: "Your Role",
            help: "Were you attending or organising this session?",
            type: "select",
            options: [
              { value: "", label: "Select Role" },
              { value: "Attending", label: "Attending" },
              { value: "Organising", label: "Organising" },
            ],
          },
          {
            name: "exercise",
            label: "Exercise Type",
            help: "What kind of exercise was it?",
            type: "select",
            options: [
              { value: "", label: "Select Exercise Type" },
              { value: "Yoga", label: "Yoga" },
              { value: "Sports", label: "Sports" },
              { value: "Gym / Strength Training", label: "Gym / Strength Training" },
              { value: "Cardio / Running", label: "Cardio / Running" },
              { value: "Other", label: "Other" },
            ],
          },
          {
            name: "hours",
            label: "Hours Spent",
            help: "How many hours was the session?",
            type: "number",
            min: 0.5,
            step: 0.5,
            placeholder: "e.g. 1.5",
          },
        ],
      },
      {
        id: "blood-donation",
        name: "Blood Donation",
        icon: "droplet",
        points: 150,
        title: "Blood Donation",
        description: "Donate blood and help save lives.",
        fields: [
          titleField("e.g. Donated blood at the Red Cross blood camp"),
          {
            name: "blood_group",
            label: "Blood Group",
            help: "Select your blood group.",
            type: "select",
            options: [
              { value: "", label: "Select Blood Group" },
              ...["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((value) => ({
                value,
                label: value,
              })),
            ],
          },
        ],
      },
      {
        id: "health-camp",
        name: "Health Camp",
        icon: "hospital",
        points: 130,
        title: "Health Camp Organising",
        description: "Organise health camps for dental, mental, eye or other checkups.",
        fields: [
          titleField("e.g. Free dental checkup camp for local residents"),
          {
            name: "camp_category",
            label: "Camp Category",
            help: "What type of health camp did you organise?",
            type: "select",
            options: [
              { value: "", label: "Select Camp Category" },
              { value: "Dental", label: "Dental" },
              { value: "Mental Health", label: "Mental Health" },
              { value: "Eye", label: "Eye" },
              { value: "Other", label: "Other" },
            ],
          },
        ],
      },
    ],
  },
  samaj: {
    domain: "samaj",
    kicker: "SAMAJ KARMA",
    title: "Samaj Karma Dashboard",
    navTitle: "Samaj",
    description: "Record the work you do for your community and shared public life.",
    activities: [
      {
        id: "volunteering-ngo",
        name: "Volunteering NGO",
        icon: "handshake",
        points: 90,
        title: "Volunteering NGO",
        description: "Volunteer with an NGO and contribute to their mission.",
        fields: [
          {
            name: "ngo_name",
            label: "NGO Name",
            help: "Which organisation did you volunteer with?",
            type: "text",
            placeholder: "e.g. Goonj, Smile Foundation",
          },
          {
            name: "role",
            label: "Task / Role",
            help: "What did you do there?",
            type: "text",
            placeholder: "e.g. Packing relief kits, event coordination",
          },
        ],
      },
      {
        id: "awareness-program",
        name: "Awareness Program",
        icon: "megaphone",
        points: 70,
        title: "Awareness Program",
        description: "Attend or organise programs on safety, mental health, education and more.",
        fields: [
          titleField("e.g. Road safety awareness session, Mental health workshop"),
          {
            name: "role",
            label: "Your Role",
            help: "Were you attending or organising this program?",
            type: "select",
            options: [
              { value: "", label: "Select Role" },
              { value: "Attending", label: "Attending" },
              { value: "Organising", label: "Organising" },
            ],
          },
        ],
      },
      {
        id: "disaster-support",
        name: "Disaster Support",
        icon: "life-buoy",
        points: 150,
        title: "Natural Disaster Support",
        description: "Help with relief work after floods, fires or other disasters.",
        fields: [titleField("e.g. Flood relief distribution, Earthquake rescue support")],
      },
      {
        id: "community-service",
        name: "Community Service",
        icon: "broom",
        points: 80,
        title: "Community Service",
        description: "Clean roads, rivers, lakes and other public spaces.",
        fields: [titleField("e.g. Road cleaning drive, River cleanup")],
      },
    ],
  },
  suraksha: {
    domain: "suraksha",
    kicker: "SURAKSHA KARMA",
    title: "Suraksha Karma Dashboard",
    navTitle: "Suraksha",
    description: "Log the actions you take to keep others safe and protected.",
    activities: [
      {
        id: "women-safety",
        name: "Women Safety",
        icon: "shield",
        points: 100,
        title: "Women Safety Support",
        description: "Help create a safer environment for women around you.",
        fields: [titleField("e.g. Escorted a woman home safely, Helped report harassment")],
      },
      {
        id: "scam-reporting",
        name: "Scam Reporting",
        icon: "ban",
        points: 70,
        title: "Scam Reporting",
        description: "Report scams and fraud attempts to protect others.",
        fields: [titleField("e.g. Fake lottery message, Phishing call, OTP fraud attempt")],
      },
      {
        id: "fake-news-reporting",
        name: "Fake News Reporting",
        icon: "newspaper",
        points: 60,
        title: "Fake News Reporting",
        description: "Flag misinformation and rumors spreading on social media.",
        fields: [titleField("e.g. WhatsApp forward, Facebook post, Local rumor")],
      },
      {
        id: "life-saving",
        name: "Life Saving Support",
        icon: "ambulance",
        points: 150,
        title: "Life Saving Support",
        description: "Help save lives during accidents and emergencies.",
        fields: [titleField("e.g. Helped an accident victim, Assisted during a medical emergency")],
      },
    ],
  },
  vidya: {
    domain: "vidya",
    kicker: "VIDYA KARMA",
    title: "Vidya Karma Dashboard",
    navTitle: "Vidya",
    description: "Share knowledge, mentor others, and turn learning into karma.",
    activities: [
      {
        id: "career-counselling",
        name: "Career Counselling",
        icon: "compass",
        points: 100,
        title: "Career Counselling",
        description: "Organise or support career guidance sessions for students.",
        fields: [
          titleField("e.g. Career guidance session for 12th grade students"),
          {
            name: "students_guided",
            label: "Number of Students Guided",
            help: "How many students did you guide?",
            type: "number",
            min: 1,
            placeholder: "e.g. 15",
          },
        ],
      },
      {
        id: "digital-literacy",
        name: "Digital Literacy",
        icon: "laptop",
        points: 80,
        title: "Digital Literacy",
        description: "Teach digital and cyber safety skills to those who need them.",
        fields: [
          titleField("e.g. Cyber safety workshop, Basic smartphone usage training"),
          {
            name: "topic",
            label: "Topic Covered",
            help: "What did you teach?",
            type: "text",
            placeholder: "e.g. Cyber fraud awareness, Safe internet usage, Online banking safety",
          },
        ],
      },
      {
        id: "financial-literacy",
        name: "Financial Literacy",
        icon: "coins",
        points: 80,
        title: "Financial Literacy",
        description: "Help others understand savings, budgeting and basic finance.",
        fields: [
          titleField("e.g. Savings and budgeting workshop for daily wage workers"),
          {
            name: "topic",
            label: "Topic Covered",
            help: "What did you teach?",
            type: "text",
            placeholder: "e.g. Budgeting, Savings accounts, Investment basics",
          },
        ],
      },
      {
        id: "teach-children",
        name: "Teach Children",
        icon: "book-open",
        points: 90,
        title: "Teaching Underprivileged Children",
        description: "Teach or mentor underprivileged children in various subjects.",
        fields: [
          titleField("e.g. Taught basic maths to underprivileged children"),
          {
            name: "subject",
            label: "Subject Taught",
            help: "Which subject did you teach?",
            type: "text",
            placeholder: "e.g. Mathematics, English, Science",
          },
          {
            name: "students_taught",
            label: "Number of Students Taught",
            help: "How many children attended?",
            type: "number",
            min: 1,
            placeholder: "e.g. 12",
          },
        ],
      },
    ],
  },
  seva: {
    domain: "seva",
    kicker: "KARMA OF SELFLESS SERVICE",
    title: "Seva Karma",
    navTitle: "Seva",
    description: "Record an act of selfless service and let Karma AI verify your contribution.",
    backHref: "/#karmas",
    backLabel: "Back to Karma Domains",
    activities: [
      {
        id: "feed-hungry",
        name: "Feed the Hungry",
        icon: "utensils",
        points: 80,
        title: "Feed the Hungry",
        description: "Distribute meals to people in need.",
        fields: [],
      },
      {
        id: "donate-essentials",
        name: "Donate Essentials",
        icon: "shirt",
        points: 60,
        title: "Donate Essentials",
        description: "Give old clothes, blankets or books to those who need them.",
        fields: [],
      },
      {
        id: "elderly-care",
        name: "Elderly Care Visit",
        icon: "elderly",
        points: 90,
        title: "Elderly Care Visit",
        description: "Spend time helping or checking in on elderly people.",
        fields: [],
      },
      {
        id: "teach-support",
        name: "Community Teaching",
        icon: "book-open",
        points: 70,
        title: "Community Teaching Support",
        description: "Teach or mentor underprivileged children or adults.",
        fields: [],
      },
    ],
  },
};

export function getActivityDashboard(domain: string): ActivityDashboardConfig | undefined {
  return ACTIVITY_DASHBOARDS[domain];
}

type Reviewer = { name: string; photo?: string; location: string; subject: string }
type ChapterStory = {
  name: string
  thumbnail?: string
  location?: string
  subject?: string
  story: string
  poster?: string
  video?: string
  instagram?: string
  captions?: string
}
type ChapterContent = {
  cases: ChapterStory[]
  partners: { name: string; city: string; logo?: string }[]
  reviews: (Reviewer & { year: string; quote: string })[]
}

// Keep approved material separate from the examples used by the dev server.
const emptyContent = (): ChapterContent => ({ cases: [], partners: [], reviews: [] })
const education: ChapterContent = {
  cases: [
    { name: 'iFunpark', thumbnail: '/src/demo/lanterns.png',
      poster: '/src/demo/ifunpark-reel.jpg',
      instagram: 'https://www.instagram.com/reel/Dcq1oqypOGY/',
      story: 'Shared by Zhang Bin.' },
    { name: 'Amina', location: 'Guangzhou', subject: 'Architecture', thumbnail: '/src/demo/dragon.png',
      poster: '/src/demo/case-0.webp', video: '/src/demo/case-0.mp4',
      story: 'Amina wanted to study design in English. Comparing studio projects helped her shortlist three courses.' },
    { name: 'Daniyar', location: 'Hong Kong', subject: 'Computer science', thumbnail: '/src/demo/wall.png',
      poster: '/src/demo/case-1.webp', video: '/src/demo/case-1.mp4',
      story: 'Two deadlines fell during exams. With references ready early, Daniyar applied to both courses in time.' },
    { name: 'Aya', location: 'Shanghai', subject: 'History', thumbnail: '/src/demo/stupa.png',
      story: 'Aya chose a history programme with museum placements and prepared a translation of her transcript before applications opened.' },
  ],
  partners: [
    { name: 'River University', city: 'Guangzhou' },
    { name: 'Harbour College', city: 'Hong Kong' },
    { name: 'Eastlake Institute', city: 'Shanghai' },
    { name: 'Northgate', city: 'Beijing' },
    { name: 'Eastbridge', city: 'Shenzhen' },
    { name: 'Meridian', city: 'Hangzhou' },
  ],
  reviews: [
    { name: 'Amina', location: 'Guangzhou', subject: 'Architecture', year: '2025',
      quote: 'Seeing the studio projects side by side helped me decide where to apply.' },
    { name: 'Daniyar', location: 'Hong Kong', subject: 'Computer science', year: '2026',
      quote: 'The calendar helped me get my references in time for both applications.' },
  ],
}

const travel: ChapterContent = {
  cases: [
    { name: 'Campus visit', thumbnail: '/src/demo/wall.png', story: 'A school group spent a day visiting lecture halls, meeting students and comparing two campuses.' },
    { name: 'Food tour', thumbnail: '/src/demo/lanterns.png', story: 'A language class practised ordering local dishes on a guided walk through the market.' },
    { name: 'Heritage', thumbnail: '/src/demo/stupa.png', story: 'History students mapped a walking route with a local guide and documented each stop.' },
    { name: 'Exchange', thumbnail: '/src/demo/dragon.png', story: 'Visiting teachers observed a lesson and stayed for a workshop with their hosts.' },
  ],
  partners: [
    { name: 'Pine Routes', city: 'Beijing' }, { name: 'South Gate', city: 'Guangzhou' },
    { name: 'Lantern Walks', city: 'Shanghai' }, { name: 'Harbour Tours', city: 'Hong Kong' },
    { name: 'Jade Trail', city: 'Hangzhou' }, { name: 'Eastward', city: 'Shenzhen' },
  ],
  reviews: [
    { name: 'Mira', subject: 'School trip', location: 'Beijing', year: '2025', quote: 'The students had a whole afternoon to ask their hosts about campus life.' },
    { name: 'Alan', subject: 'Teacher exchange', location: 'Guangzhou', year: '2026', quote: 'Seeing the class in action gave us ideas for our own lessons.' },
  ],
}
const media: ChapterContent = {
  cases: [
    { name: 'Portrait', thumbnail: '/src/demo/dragon.png', story: 'A short portrait follows a craft teacher through a day in the workshop.' },
    { name: 'Night market', thumbnail: '/src/demo/lanterns.png', story: 'Market traders tell the story of their neighbourhood through the sounds of a rainy evening.' },
    { name: 'Field notes', thumbnail: '/src/demo/stupa.png', story: 'A student documentary pairs field recordings with interviews from a research trip.' },
    { name: 'Travel film', thumbnail: '/src/demo/wall.png', story: 'One mountain journey became a short film and three vertical clips for social media.' },
  ],
  partners: [
    { name: 'Open Frame', city: 'Guangzhou' }, { name: 'Ink Films', city: 'Hong Kong' },
    { name: 'Lightroom Studio', city: 'Shanghai' }, { name: 'Sound Field', city: 'Beijing' },
    { name: 'Red Cut', city: 'Shenzhen' }, { name: 'Stillwater', city: 'Hangzhou' },
  ],
  reviews: [
    { name: 'Lina', subject: 'Portrait film', location: 'Guangzhou', year: '2026', quote: 'The team captured the small rituals that make our workshop feel like home.' },
    { name: 'Sam', subject: 'Short film', location: 'Hong Kong', year: '2025', quote: 'We used the full film at our event and the short cuts in our campaign.' },
  ],
}
const trade: ChapterContent = {
  cases: [
    { name: 'Lighting', thumbnail: '/src/demo/lanterns.png', story: 'A retailer compared lantern samples for colour, finish and ease of assembly before ordering.' },
    { name: 'Ceramics', thumbnail: '/src/demo/dragon.png', story: 'A design studio checked glaze samples with two workshops before choosing a supplier.' },
    { name: 'Packaging', thumbnail: '/src/demo/stupa.png', story: 'An importer tested a new protective insert for fragile items before a larger shipment.' },
    { name: 'Freight', thumbnail: '/src/demo/wall.png', story: 'A distributor coordinated pickup dates with two suppliers to send both orders together.' },
  ],
  partners: [
    { name: 'River Freight', city: 'Guangzhou' }, { name: 'Cedar Works', city: 'Foshan' },
    { name: 'Bay Supply', city: 'Shenzhen' }, { name: 'Portline', city: 'Ningbo' },
    { name: 'Crossing', city: 'Shanghai' }, { name: 'Paper Mill', city: 'Dongguan' },
  ],
  reviews: [
    { name: 'Arman', subject: 'Product sourcing', location: 'Foshan', year: '2026', quote: 'Having both samples on the same table made the difference in finish obvious.' },
    { name: 'Aliya', subject: 'Export', location: 'Ningbo', year: '2025', quote: 'Our suppliers knew exactly when and where to deliver their orders.' },
  ],
}

export default {
  language: 'English',
  title: 'TezPeak | Education, Travel, Media & Trade',
  description: 'Founded in Guangzhou, TezPeak helps with university admissions in China and Hong Kong, group travel, film production and sourcing in China.',
  nav: {
    home: 'TezPeak home',
    skip: 'Skip to content',
    main: 'Main navigation',
    menu: 'Menu',
    languages: 'Language',
    contact: 'Contact us',
    about: 'About',
    top: 'Back to top',
    motion: 'Page turns',
    off: 'Off',
    on: 'On',
  },
  hero: {
    label: 'Founded in Guangzhou',
    heading: 'Your partner in China',
    intro: 'We guide university applications in China and Hong Kong, organise group trips, produce films and help businesses find suppliers in China.',
    explore: 'Open the book',
    scroll: 'Scroll to open',
  },
  book: {
    label: 'TezPeak service guide',
    previous: 'Previous page',
    next: 'Next page',
    cover: 'Cover',
    close: 'Close',
    chapter: 'Chapter',
    explore: 'Select an object to explore. Drag to rotate.',
  },
  admissions: {
    back: 'Back to {service}',
    tabs: { overview: 'Overview', cases: 'Stories', partners: 'Partners', reviews: 'Reviews' },
    readStory: 'Read story', closeStory: 'Close story',
    previous: 'Previous story', next: 'Next story',
    play: 'Play story', instagram: 'View on Instagram', previewReel: 'Preview Reel',
    videoError: 'The video could not be played.', openFile: 'Open video file',
    content: {
      education: { published: emptyContent(), examples: education },
      travel: { published: emptyContent(), examples: travel },
      media: { published: emptyContent(), examples: media },
      trade: { published: emptyContent(), examples: trade },
    },
  },
  services: {
    education: {
      name: 'Education',
      heading: 'Your path to university',
      intro: 'We help students and families choose a programme and apply to universities in mainland China and Hong Kong.',
      items: [
        { object: 'University', tip: 'Compare course content and the language of instruction.',
          title: 'University admissions in China & Hong Kong',
          detail: 'We help you find a programme that matches your interests, grades and language skills.',
          points: ['Compare courses and teaching languages', 'Check each university’s entry requirements', 'Shortlist the universities you’ll apply to'] },
        { object: 'Calendar', tip: 'Work backwards from each application deadline.',
          title: 'Your application timeline',
          detail: 'We build an application calendar around your schoolwork and exams.',
          points: ['Map out each programme’s deadlines', 'Plan time for references and translations', 'Set dates for review and submission'] },
        { object: 'Diploma', tip: 'Check whether your transcripts need a translation.',
          title: 'Documents for admission',
          detail: 'We check your documents together before you submit your application.',
          points: ['Make a checklist for each university', 'Check which transcripts need translation', 'Review your files and plan the next steps'] },
      ],
      action: 'Ask about admissions',
      hint: 'What would you like to study, or what would you like to know as a parent?',
    },
    travel: {
      name: 'Travel',
      heading: 'Beyond the classroom',
      intro: 'We plan first-hand experiences in China for student groups, educators and business delegations.',
      items: [
        { object: 'Pagoda', tip: 'What should your group learn on this trip?', title: 'Choose the purpose of your trip', detail: 'Start with a campus visit, an educational camp, a professional exchange or a business trip.',
          points: ['Choose a focus for your group', 'Agree on dates and the group size', 'Set a budget for visits and transport'] },
        { object: 'Bridge', tip: 'Allow time for travel between visits.', title: 'Build your itinerary', detail: 'We plan a route around your group’s interests, from university visits to cultural activities.',
          points: ['Pick the places you want to visit', 'Check travel time between stops', 'Leave time for breaks and questions'] },
        { object: 'Boat', tip: 'Who would your group like to meet along the way?', title: 'Meet local communities', detail: 'Explore schools, institutions or businesses first-hand and connect with the people behind them.',
          points: ['Choose schools, studios or factories to visit', 'Prepare questions for your hosts', 'Plan a follow-up after the trip'] },
      ],
      action: 'Plan a trip',
      hint: 'Tell us about your group and where you’d like to go.',
    },
    media: {
      name: 'Media',
      heading: 'Stories that move people',
      intro: 'We bring the people and purpose behind schools, companies and organisations to life on film.',
      items: [
        { object: 'Storyboard', tip: 'Choose one moment you want viewers to remember.', title: 'Find the story', detail: 'Tell us about your audience and the people behind your organisation. Together we shape the focus of the film.',
          points: ['Define who will watch the film', 'Choose a person to follow', 'Sketch the opening and closing scenes'] },
        { object: 'Camera', tip: 'List the people and locations you want to film.', title: 'Plan and film', detail: 'Choose the right format for the story, from a documentary interview to on-site event coverage.',
          points: ['Pick locations and interview subjects', 'Agree on a shooting schedule', 'Record interviews and supporting footage'] },
        { object: 'Filmstrip', tip: 'Where will the finished film be shown?', title: 'Bring the edit together', detail: 'We turn the footage into a brand film, a campaign video or short clips for social channels.',
          points: ['Review a first cut with your team', 'Check the sound, titles and subtitles', 'Export versions for each platform'] },
      ],
      action: 'Discuss a video project',
      hint: 'What story do you want to tell, and who is it for?',
    },
    trade: {
      name: 'Trade',
      heading: 'Source with confidence',
      intro: 'We support importers, distributors and brands looking for products and manufacturing partners in China.',
      items: [
        { object: 'Sample crate', tip: 'Start with the product specifications and quantity.', title: 'Identify products and suppliers', detail: 'Define the product you need and explore potential sourcing and manufacturing partners in China.',
          points: ['List specifications and order quantities', 'Compare supplier capabilities', 'Request samples for review'] },
        { object: 'Factory', tip: 'Ask about sample availability and production time.', title: 'Talk to manufacturers', detail: 'We help you communicate product requirements and clarify questions with factories and suppliers.',
          points: ['Share drawings and materials with the factory', 'Confirm sample costs and production time', 'Record the changes you agree on'] },
        { object: 'Container ship', tip: 'Confirm the destination and expected delivery date.', title: 'Coordinate export', detail: 'Work through the export arrangements with your supplier and get support with cross-border trade.',
          points: ['Confirm the destination and delivery date', 'Agree on packaging and shipping details', 'Coordinate the handover with your supplier'] },
      ],
      action: 'Ask about sourcing',
      hint: 'What product or type of supplier are you looking for?',
    },
  },
  about: {
    label: 'About TezPeak',
    heading: 'Opportunity across borders.',
    story: 'TezPeak was founded by former educators in Guangzhou. We bring a teacher’s approach to every conversation, listening first and making the next steps clear.',
    scope: 'From choosing a university to organising a visit, telling a story or finding a supplier, we help people and organisations build connections in China and beyond.',
  },
  form: {
    intro: 'Tell us what you have in mind. Choose how you’d like our team to reach you.',
    direction: 'I’m interested in',
    choose: 'Choose a service',
    name: 'Your name',
    channel: 'How should we reply?',
    email: 'Email',
    messenger: 'Messenger',
    emailAddress: 'Email address',
    website: 'Website',
    messengerApp: 'Choose a messenger',
    whatsapp: 'WhatsApp number',
    telegram: 'Telegram username',
    wechat: 'WeChat ID',
    invalidNumber: 'Enter a phone number with the country code.',
    invalidUser: 'Enter your username or ID without spaces.',
    handle: 'App and username or number',
    handleHint: 'e.g. WeChat, your ID',
    message: 'Message',
    optional: 'optional',
    hint: 'How can we help?',
    consent: 'I agree to TezPeak processing my details to respond to my enquiry.',
    privacy: 'Privacy policy',
    send: 'Send enquiry',
    sending: 'Sending…',
    sent: 'Thank you. We’ve received your enquiry.',
    another: 'Send another enquiry',
    error: 'We couldn’t confirm delivery. Your details are still here. Please try again.',
    invalid: 'Please complete this field.',
    invalidEmail: 'Enter a valid email address.',
    invalidConsent: 'Please confirm your consent before sending.',
    preview: 'Preview only. Sending is not connected. Please use sample details.',
    previewResult: 'Form checked. No details were sent or saved.',
    previewButton: 'Check enquiry',
  },
}

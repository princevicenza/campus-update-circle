import studentLife from '@/assets/student-life.jpg';
import studyLife from '@/assets/study-life.jpg';
export { studentLife, studyLife };
export const categories = ['All updates','Campus news','Announcements','Student stories','Events','Opportunities','Resources','Lost & found'];
export const levels = ['100L','200L','300L','400L','500L','600L','Graduate'];
export const directory: Record<string,string[]> = {
'Agriculture':['Agricultural Economics','Agricultural Extension and Rural Development','Animal Sciences','Crop Production and Protection','Family, Nutrition and Consumer Sciences','Plant Science'],
'Arts':['Dramatic Arts','English','Foreign Languages','History','Linguistics and African Languages','Music','Philosophy','Religious Studies'],
'Social Sciences':['Economics','Demography and Social Statistics','Geography','Political Science','Psychology','Sociology and Anthropology','Information Science','Mass Communication','Broadcast Journalism','Film Production'],
'Law':['Business Law','International Law','Jurisprudence and Private Law','Public Law'],
'Science':['Biochemistry','Botany','Chemistry','Geology','Mathematics','Microbiology','Physics','Zoology'],
'Education':['Adult Education and Lifelong Learning','Arts and Social Science Education','Educational Foundations and Counselling','Educational Management','Educational Technology and Library Studies','Kinesiology, Health Education and Recreation','Science and Technology Education'],
'Pharmacy':['Clinical Pharmacy and Pharmacy Administration','Pharmaceutical Microbiology','Pharmacology','Pharmaceutics and Industrial Pharmacy','Pharmaceutical Chemistry','Pharmacognosy'],
'Technology':['Agricultural and Environmental Engineering','Aerospace Engineering','Chemical Engineering','Civil Engineering','Electronic and Electrical Engineering','Food Science and Technology','Materials Science and Engineering','Mechanical Engineering'],
'Administration':['Accounting','Business Administration','International Relations','Local Government and Development Studies','Public Administration'],
'Environmental Design and Management':['Architecture','Building','Estate Management','Fine and Applied Arts','Quantity Surveying','Surveying and Geoinformatics','Urban and Regional Planning'],
'Computing':['Computer Science and Engineering','Cyber Security','Software Engineering','Intelligent Systems','Information Systems'],
'College of Health Sciences':['Medicine and Surgery','Dentistry','Nursing Science','Medical Rehabilitation','Human Nutrition and Dietetics']
};
export const faculties = Object.keys(directory);
export const samples = [
{id:'sample-community', title:'Every voice. Every corner of campus.',body:'From the lecture hall to the amphitheatre, student life is full of stories worth sharing. My Campulse is a space for the OAU community to connect through independent, student-led reporting.\n\nHave a story, a helpful notice, or a student initiative to share? Send it to our editorial team for review. Include a source so we can check the details before publication.',category:'Student stories',author_name:'My Campulse editorial team',source:'My Campulse launch preview',created_at:'2026-10-23T12:00:00Z',faculty:'Campus-wide',department:'',level:'',sponsored:false,status:'published',image:studentLife,summary:'The people, ideas, and everyday moments that make our community more than a campus.'},
{id:'sample-study',title:'Finding your people, one study session at a time',body:'A shared notebook. A question answered. A study group that makes a difficult topic feel possible. Lecture Room brings class discussions and study resources into one place.\n\nThis is an illustrative student story, not a report of a real event.',category:'Student stories',author_name:'My Campulse editorial team',source:'Illustrative preview',created_at:'2026-10-23T10:00:00Z',faculty:'Campus-wide',department:'',level:'',sponsored:false,status:'published',image:studyLife,summary:'Small circles, big ideas. A look at the power of learning together.'},
];
export const dateLabel=(date:string)=>new Date(date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
export const pollId='launch-priorities';
export const pollChoices=['Study spaces','Campus events','Career opportunities','Class updates'];
/** Admins always publish; other roles publish only when an admin enabled them (defaults to editors). */
export function canPublish(roles: string[], publishRoles: string[] = ['editor']) { return roles.some(role => role === 'admin' || publishRoles.includes(role)); }
export const applicableRoles = ['editor','lecturer','class_rep','pro','senate','moderator'] as const;
const roleNames: Record<string,string> = {admin:'Admin',editor:'Editor',lecturer:'Verified lecturer',class_rep:'Class rep',pro:'PRO',senate:'Student senate',moderator:'Moderator'};
export const roleLabel = (role:string) => roleNames[role] ?? role;
const rolePriority = ['admin','lecturer','editor','pro','senate','class_rep','moderator'];
/** Highest-ranking verified role, used for the single badge shown next to a name. */
export function topRole<T extends {role:string}>(roles:T[]):T|undefined { return [...roles].filter(r=>rolePriority.includes(r.role)).sort((a,b)=>rolePriority.indexOf(a.role)-rolePriority.indexOf(b.role))[0]; }
/** Only administrators may approve student-authority applications. */
export function canApproveRoles(roles:string[]) { return roles.includes('admin'); }
export function adsAllowed(surface:string) { return !['Lecture Room','Anonymous questions'].includes(surface); }
export function requiresAccount(action:string) { return ['Comment','Vote','Submit','Join room','Anonymous question'].includes(action); }
export const adPlacements = {
  top: { label: 'Top of the campus feed', weekly: 15000 },
  bottom: { label: 'Bottom of the campus feed', weekly: 8000 },
} as const;
export type AdPlacement = keyof typeof adPlacements;
export const adPrice = (placement: AdPlacement, weeks: number) => adPlacements[placement].weekly * weeks;
export const isAdLive = (ad: { status: string; starts_at: string | null; ends_at: string | null }) =>
  ad.status === 'active' && !!ad.starts_at && !!ad.ends_at && new Date(ad.starts_at) <= new Date() && new Date(ad.ends_at) > new Date();
/** Short social counts: 999, 1.2K, 3.4M. */
export const compactCount = (n: number) => n < 1000 ? String(n) : n < 1_000_000 ? `${+(n / 1000).toFixed(1)}K` : `${+(n / 1_000_000).toFixed(1)}M`;
export const naira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`;

export const blogSections = ['News','Opinion','Tech','Lifestyle'] as const;
export const blogLabel = (category: string, section?: string) => category === 'Blog' ? (section ? `Blog · ${section}` : 'Blog') : category;

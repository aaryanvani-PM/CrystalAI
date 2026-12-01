import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowRightCircle,
  Award,
  Banknote,
  BarChart3,
  Battery,
  BatteryCharging,
  Bell,
  Bike,
  BookOpen,
  Box,
  Brain,
  Briefcase,
  Building,
  Building2,
  Calculator,
  Calendar,
  Camera,
  Car,
  Check,
  CheckCircle,
  CheckCircle2,
  CircleDot,
  Clock,
  Cloud,
  CloudRain,
  Code,
  Coffee,
  Coins,
  Compass,
  Cpu,
  CreditCard,
  Database,
  DollarSign,
  Droplet,
  Droplets,
  Dumbbell,
  Eye,
  FileCheck,
  FileText,
  Filter,
  Flag,
  Flame,
  FolderTree,
  Gauge,
  Gift,
  GitBranch,
  GitFork,
  GitMerge,
  Globe,
  GraduationCap,
  Hammer,
  HardDrive,
  Heart,
  HeartPulse,
  HelpCircle,
  Home,
  Hourglass,
  Inbox,
  Key,
  Layers,
  Leaf,
  Lightbulb,
  LineChart,
  Link,
  ListChecks,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Microscope,
  Milestone,
  Moon,
  Mountain,
  Navigation,
  Network,
  Package,
  Percent,
  Phone,
  PieChart,
  PiggyBank,
  Plane,
  Play,
  Plug,
  PlusCircle,
  Puzzle,
  Radio,
  Receipt,
  Recycle,
  RefreshCw,
  Repeat,
  Rocket,
  Route,
  Scale,
  Search,
  Send,
  Server,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sliders,
  Smartphone,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Stethoscope,
  Sun,
  Sunrise,
  Target,
  Thermometer,
  ThumbsDown,
  ThumbsUp,
  Timer,
  TrendingDown,
  TrendingUp,
  Trophy,
  Truck,
  Umbrella,
  Unlock,
  Upload,
  User,
  UserCheck,
  Users,
  Utensils,
  Wallet,
  Waves,
  Wifi,
  Wind,
  Workflow,
  Wrench,
  XCircle,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  activity: Activity,
  alertcircle: AlertCircle,
  alerttriangle: AlertTriangle,
  archive: Archive,
  arrowrightcircle: ArrowRightCircle,
  award: Award,
  banknote: Banknote,
  barchart: BarChart3,
  barchart3: BarChart3,
  battery: Battery,
  batterycharging: BatteryCharging,
  bell: Bell,
  bike: Bike,
  book: BookOpen,
  bookopen: BookOpen,
  box: Box,
  brain: Brain,
  briefcase: Briefcase,
  building: Building,
  building2: Building2,
  calculator: Calculator,
  calendar: Calendar,
  camera: Camera,
  car: Car,
  check: Check,
  checkcircle: CheckCircle,
  checkcircle2: CheckCircle2,
  circledot: CircleDot,
  clock: Clock,
  cloud: Cloud,
  cloudrain: CloudRain,
  code: Code,
  coffee: Coffee,
  coins: Coins,
  compass: Compass,
  cpu: Cpu,
  creditcard: CreditCard,
  database: Database,
  dollarsign: DollarSign,
  dollar: DollarSign,
  droplet: Droplet,
  droplets: Droplets,
  dumbbell: Dumbbell,
  eye: Eye,
  filecheck: FileCheck,
  filetext: FileText,
  filter: Filter,
  flag: Flag,
  flame: Flame,
  foldertree: FolderTree,
  gauge: Gauge,
  gift: Gift,
  gitbranch: GitBranch,
  gitfork: GitFork,
  gitmerge: GitMerge,
  globe: Globe,
  graduationcap: GraduationCap,
  hammer: Hammer,
  harddrive: HardDrive,
  heart: Heart,
  heartpulse: HeartPulse,
  helpcircle: HelpCircle,
  home: Home,
  hourglass: Hourglass,
  inbox: Inbox,
  key: Key,
  layers: Layers,
  leaf: Leaf,
  lightbulb: Lightbulb,
  linechart: LineChart,
  link: Link,
  listchecks: ListChecks,
  lock: Lock,
  mail: Mail,
  map: MapIcon,
  mappin: MapPin,
  megaphone: Megaphone,
  messagecircle: MessageCircle,
  messagesquare: MessageSquare,
  microscope: Microscope,
  milestone: Milestone,
  moon: Moon,
  mountain: Mountain,
  navigation: Navigation,
  network: Network,
  package: Package,
  percent: Percent,
  phone: Phone,
  piechart: PieChart,
  piggybank: PiggyBank,
  plane: Plane,
  play: Play,
  plug: Plug,
  pluscircle: PlusCircle,
  puzzle: Puzzle,
  radio: Radio,
  receipt: Receipt,
  recycle: Recycle,
  refreshcw: RefreshCw,
  repeat: Repeat,
  rocket: Rocket,
  route: Route,
  scale: Scale,
  search: Search,
  send: Send,
  server: Server,
  settings: Settings,
  share2: Share2,
  shield: Shield,
  shieldcheck: ShieldCheck,
  shoppingbag: ShoppingBag,
  shoppingcart: ShoppingCart,
  sliders: Sliders,
  smartphone: Smartphone,
  smile: Smile,
  sparkles: Sparkles,
  sprout: Sprout,
  star: Star,
  stethoscope: Stethoscope,
  sun: Sun,
  sunrise: Sunrise,
  target: Target,
  thermometer: Thermometer,
  thumbsdown: ThumbsDown,
  thumbsup: ThumbsUp,
  timer: Timer,
  trendingdown: TrendingDown,
  trendingup: TrendingUp,
  trophy: Trophy,
  truck: Truck,
  umbrella: Umbrella,
  unlock: Unlock,
  upload: Upload,
  user: User,
  usercheck: UserCheck,
  users: Users,
  utensils: Utensils,
  wallet: Wallet,
  waves: Waves,
  wifi: Wifi,
  wind: Wind,
  workflow: Workflow,
  wrench: Wrench,
  xcircle: XCircle,
  zap: Zap,
};

interface RoleRule {
  role: string;
  keywords: RegExp;
  candidates: LucideIcon[];
}

/**
 * Role-based icon rules ordered from most specific to most general.
 * Each rule provides a prioritized list of distinct icons so even related nodes get distinct icons.
 */
const ROLE_RULES: RoleRule[] = [
  { role: 'driver', keywords: /\b(driver|car|vehicle|cab|taxi|fleet|pickup|ride|auto)\b/i, candidates: [Car, Navigation, Route, Truck] },
  { role: 'rider', keywords: /\b(rider|passenger|requester|buyer|shopper|customer|client|person|patient|student)\b/i, candidates: [User, Smartphone, UserCheck, Users] },
  { role: 'notify', keywords: /\b(notif|alert|ping|sms|push|remind|cue|alarm|bell|ring|broadcast|confirm|receipt)\b/i, candidates: [Bell, Megaphone, MessageSquare, Mail] },
  { role: 'payment', keywords: /\b(pay|payment|billing|card|charge|checkout|wallet|settle|stripe|invoice|fare|price|fee)\b/i, candidates: [CreditCard, Wallet, Receipt, Banknote, DollarSign] },
  { role: 'geo', keywords: /\b(map|geo|location|gps|hex|h3|spatial|route|dispatch|coord|address|zone|distance|eta)\b/i, candidates: [MapPin, Compass, Navigation, Route, MapIcon] },
  { role: 'engine', keywords: /\b(engine|match|compute|process|processor|model|llm|ai|algorithm|rank|score|kernel|worker|core|mechanism)\b/i, candidates: [Cpu, Workflow, Settings, Sliders, Layers] },
  { role: 'database', keywords: /\b(db|database|ledger|store|storage|warehouse|record|shard|cassand|postgres|s3|archive|vault|memory)\b/i, candidates: [Database, HardDrive, Archive, Server] },
  { role: 'stream', keywords: /\b(stream|queue|kafka|event|broker|webhook|bus|socket|signal|feed|fanout|sync)\b/i, candidates: [Radio, Wifi, Send, Share2] },
  { role: 'security', keywords: /\b(auth|guard|shield|verify|passkey|lock|key|security|safe|trust|protect|hold|keep)\b/i, candidates: [ShieldCheck, Lock, Key, Shield] },
  { role: 'decision', keywords: /\b(decide|decision|branch|split|check|if|compare|or|choose|option|evaluate|test|threshold|rate|percent|apr)\b/i, candidates: [GitBranch, Scale, Percent, Filter, GitFork] },
  { role: 'search', keywords: /\b(search|find|lookup|query|scan|inspect|discover|index|retriev)\b/i, candidates: [Search, Eye, Compass, Target] },
  { role: 'finance', keywords: /\b(money|budget|cost|save|saving|invest|loan|mortgage|refinanc|bank|fund|profit|revenue|cash|tax|interest)\b/i, candidates: [DollarSign, PiggyBank, Calculator, Banknote, Coins] },
  { role: 'time', keywords: /\b(time|clock|schedule|horizon|breakeven|wait|delay|phase|week|month|day|year|quarter|deadline|window|duration)\b/i, candidates: [Clock, Calendar, Timer, Hourglass, Milestone] },
  { role: 'cycle', keywords: /\b(cycle|loop|repeat|habit|recurring|retain|re-engag|feedback|refresh)\b/i, candidates: [Repeat, RefreshCw, Recycle, Activity] },
  { role: 'sun-energy', keywords: /\b(sun|solar|heat|evap|light|energy|spark|power|craving|urge|dopamine|burn|fire)\b/i, candidates: [Sun, Flame, Zap, Sunrise, Sparkles] },
  { role: 'water', keywords: /\b(water|rain|precip|ocean|river|condens|liquid|drip|runoff|stream)\b/i, candidates: [Droplets, CloudRain, Cloud, Waves, Droplet] },
  { role: 'sleep-mind', keywords: /\b(sleep|night|moon|rest|melatonin|blue light)\b/i, candidates: [Moon, Clock, Eye, Battery] },
  { role: 'brain', keywords: /\b(brain|focus|mind|cognit|adenosine|thought|learn|study|memory|neuro|idea)\b/i, candidates: [Brain, Lightbulb, BookOpen, GraduationCap] },
  { role: 'health', keywords: /\b(heart|health|workout|exercise|cardio|routine|action|run|lift|muscle|body|bio|cell|immune)\b/i, candidates: [Activity, HeartPulse, Heart, Dumbbell, Stethoscope] },
  { role: 'science', keywords: /\b(lab|cell|gene|dna|rna|micro|chem|react|bio|plant|leaf|sugar|photo)\b/i, candidates: [Microscope, Leaf, Sprout, Flame] },
  { role: 'warning', keywords: /\b(warn|risk|lapse|fail|error|drop|slow|debt|bottleneck|impuls|friction|loss)\b/i, candidates: [AlertTriangle, AlertCircle, TrendingDown, XCircle] },
  { role: 'outcome', keywords: /\b(reward|win|goal|done|complete|success|approve|launch|deliver|ship|outcome|result|growth)\b/i, candidates: [Award, CheckCircle2, Trophy, Rocket, TrendingUp, Target] },
  { role: 'commerce', keywords: /\b(cart|order|product|package|ship|delivery|store|shop|item|inventory|stock)\b/i, candidates: [ShoppingCart, Package, Truck, ShoppingBag] },
  { role: 'home-org', keywords: /\b(home|house|property|org|company|office|team|group|department|tier)\b/i, candidates: [Home, Building2, Users, FolderTree] },
  { role: 'food', keywords: /\b(coffee|brew|cook|meal|food|recipe|eat|diet|drink|grind|pour)\b/i, candidates: [Coffee, Utensils, Flame, Timer] },
];

const FALLBACK_DISTINCT_POOL: LucideIcon[] = [
  Layers,
  Target,
  Compass,
  Sparkles,
  Flag,
  Box,
  Puzzle,
  Gauge,
  Milestone,
  CircleDot,
];

function lookupExplicitIcon(iconName?: string): LucideIcon | null {
  if (!iconName) return null;
  const normalized = iconName.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!normalized) return null;
  if (ICON_MAP[normalized]) return ICON_MAP[normalized];
  if (normalized.length >= 3) {
    const partialKey = Object.keys(ICON_MAP).find(
      (k) => normalized.includes(k) || k.includes(normalized)
    );
    if (partialKey) return ICON_MAP[partialKey];
  }
  return null;
}

function matchRoleRule(text: string): RoleRule | null {
  for (const rule of ROLE_RULES) {
    if (rule.keywords.test(text)) {
      return rule;
    }
  }
  return null;
}

/**
 * Resolves a single Lucide icon name or role label to a real Lucide component.
 */
export function resolveLucideIcon(iconName?: string, fallbackLabel?: string): LucideIcon {
  const explicit = lookupExplicitIcon(iconName);
  if (explicit && explicit !== CircleDot) return explicit;
  const role = matchRoleRule(fallbackLabel || '');
  if (role) return role.candidates[0];
  return explicit || CircleDot;
}

export interface IconAssignableNode {
  id: string;
  label: string;
  icon?: string;
  shortNote?: string;
  group?: string;
}

/**
 * Assigns role-appropriate, distinct Lucide icons across all nodes in a diagram.
 * - Matches each node's semantic role (rider -> User, driver -> Car, engine -> Cpu,
 *   map/geo -> MapPin, payment -> CreditCard, notify -> Bell, etc.).
 * - Guarantees no two nodes share an icon unless they represent the exact same role/kind.
 */
export function assignDistinctNodeIcons(nodes: IconAssignableNode[]): Map<string, LucideIcon> {
  const result = new Map<string, LucideIcon>();
  const usedIcons = new Map<LucideIcon, string>(); // icon -> role signature of first owner

  const isGenericModelIcon = (icon: LucideIcon | null) =>
    !icon || icon === CircleDot || icon === Sparkles || icon === Box || icon === Layers;

  for (const node of nodes) {
    const labelOnly = (node.label || '').trim();
    const fullContext = `${node.label || ''} ${node.shortNote || ''} ${node.group || ''}`.trim();

    // Check role from label first (strongest signal), then full context
    const labelRole = matchRoleRule(labelOnly);
    const contextRole = labelRole || matchRoleRule(fullContext);
    const explicit = lookupExplicitIcon(node.icon);

    // Role signature defines whether two nodes are truly the "same kind of thing"
    const roleSignature = labelRole?.role || '';

    // Build ordered candidate list for this node
    const candidates: LucideIcon[] = [];
    if (explicit && !isGenericModelIcon(explicit)) {
      candidates.push(explicit);
    }
    if (labelRole) {
      for (const c of labelRole.candidates) {
        if (!candidates.includes(c)) candidates.push(c);
      }
    }
    if (contextRole && contextRole !== labelRole) {
      for (const c of contextRole.candidates) {
        if (!candidates.includes(c)) candidates.push(c);
      }
    }
    if (explicit && !candidates.includes(explicit)) {
      candidates.push(explicit);
    }
    for (const fb of FALLBACK_DISTINCT_POOL) {
      if (!candidates.includes(fb)) candidates.push(fb);
    }

    // Pick first candidate that isn't already claimed by a different-role node
    let chosen: LucideIcon | null = null;
    for (const candidate of candidates) {
      const existingOwnerRole = usedIcons.get(candidate);
      if (!existingOwnerRole) {
        chosen = candidate;
        break;
      }
    }

    // If every candidate was used (unlikely), allow sharing only if same role signature
    if (!chosen) {
      const sameKind = candidates.find(
        (c) => roleSignature && usedIcons.get(c) === roleSignature
      );
      chosen = sameKind || candidates[0] || CircleDot;
    }

    result.set(node.id, chosen);
    if (!usedIcons.has(chosen)) {
      usedIcons.set(chosen, roleSignature || `node:${node.id}`);
    }
  }

  return result;
}

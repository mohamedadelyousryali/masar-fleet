// The used lucide icons, grouped by what they mean in Masar. One icon, one
// category. An icon the app starts using shows up under "Uncategorized" on
// the Iconography page until it's added here.

export type IconCategory = { id: string; title: { ar: string; en: string }; icons: string[] };

export const ICON_CATEGORIES: IconCategory[] = [
  {
    id: "fleet",
    title: { ar: "الأسطول والمركبات", en: "Fleet and vehicles" },
    icons: ["Truck", "TruckElectric", "Car", "CarFront", "Gauge", "Fuel", "Droplet", "Flame", "Wrench", "HardHat", "Warehouse", "Building2"],
  },
  {
    id: "tracking",
    title: { ar: "الخريطة والتتبع", en: "Map and tracking" },
    icons: ["Map", "MapPin", "MapPinned", "Route", "Navigation", "Square", "RadioTower", "Signal", "WifiOff", "Globe2"],
  },
  {
    id: "shipments",
    title: { ar: "الشحنات", en: "Shipments" },
    icons: ["Package", "PackagePlus", "PackageCheck", "PackageMinus", "PackageX"],
  },
  {
    id: "people",
    title: { ar: "الأشخاص", en: "People" },
    icons: ["User", "UserRound", "Users", "UserPlus", "UserCog", "UserX"],
  },
  {
    id: "time",
    title: { ar: "الوقت والمواعيد", en: "Time and schedule" },
    icons: ["Clock", "Clock3", "Timer", "Hourglass", "CalendarDays", "CalendarCheck", "CalendarClock"],
  },
  {
    id: "money",
    title: { ar: "المال", en: "Money" },
    icons: ["Wallet", "CircleDollarSign", "Receipt"],
  },
  {
    id: "reports",
    title: { ar: "التقارير والبيانات", en: "Reports and data" },
    icons: ["BarChart3", "BarChartHorizontal", "LineChart", "PieChart", "TrendingUp", "TrendingDown", "ArrowUpRight", "ArrowDownRight", "Table2", "List", "FileText", "FileSpreadsheet", "FileBarChart", "FileWarning", "FileAudio", "StickyNote", "Printer"],
  },
  {
    id: "messages",
    title: { ar: "الرسائل والوسائط", en: "Messages and media" },
    icons: ["MessageSquare", "MessagesSquare", "MessageCircle", "MessageSquareWarning", "MailCheck", "Bell", "Phone", "Smartphone", "Send", "SendHorizontal", "Paperclip", "Camera", "Mic", "Volume2", "Play", "Pause"],
  },
  {
    id: "status",
    title: { ar: "الحالة والتنبيهات", en: "Status and alerts" },
    icons: ["CircleCheck", "CheckCheck", "Info", "HelpCircle", "CircleAlert", "TriangleAlert", "OctagonAlert", "XCircle", "Ban", "Siren", "ShieldCheck", "ShieldAlert", "CircleDot", "Loader2"],
  },
  {
    id: "safety",
    title: { ar: "السائق والسلامة", en: "Driver and safety" },
    icons: ["HeartPulse", "LifeBuoy", "Coffee", "ThumbsUp", "ThumbsDown"],
  },
  {
    id: "actions",
    title: { ar: "الإجراءات", en: "Actions" },
    icons: ["Plus", "Pencil", "Trash2", "Save", "Check", "X", "Search", "SearchX", "SlidersHorizontal", "Download", "Upload", "ExternalLink", "RotateCcw", "Eye", "EyeOff", "Lock", "Delete", "MoreHorizontal", "Sparkles", "Zap", "LogOut"],
  },
  {
    id: "navigation",
    title: { ar: "التنقل في الواجهة", en: "Interface navigation" },
    icons: ["House", "ChevronLeft", "ChevronRight", "ChevronDown", "ChevronsUpDown", "ArrowLeft", "ArrowRight", "ArrowRightLeft", "PanelLeftIcon"],
  },
  {
    id: "app",
    title: { ar: "التطبيق والإعدادات", en: "App and settings" },
    icons: ["Settings", "Languages", "Sun", "Moon", "Monitor", "FlaskConical"],
  },
];

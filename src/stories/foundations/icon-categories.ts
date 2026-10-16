// The used lucide icons, grouped by what they mean in Masar. One icon, one
// category. An icon the app starts using shows up under "Uncategorized" on
// the Iconography page until it's added here.

export type IconCategory = { id: string; title: { ar: string; en: string }; icons: string[] };

export const ICON_CATEGORIES: IconCategory[] = [
  {
    id: "fleet",
    title: { ar: "الأسطول والمركبات", en: "Fleet and vehicles" },
    icons: ["Truck", "TruckElectric", "Gauge", "Fuel", "Droplet", "Flame", "Wrench"],
  },
  {
    id: "tracking",
    title: { ar: "الخريطة والتتبع", en: "Map and tracking" },
    icons: ["Map", "MapPin", "Route", "Navigation", "Square", "RadioTower", "Signal", "WifiOff"],
  },
  {
    id: "shipments",
    title: { ar: "الشحنات", en: "Shipments" },
    icons: ["Package", "PackagePlus", "PackageCheck", "PackageMinus", "PackageX"],
  },
  {
    id: "people",
    title: { ar: "الأشخاص", en: "People" },
    icons: ["User", "Users", "UserPlus", "UserCog", "UserX"],
  },
  {
    id: "time",
    title: { ar: "الوقت والمواعيد", en: "Time and schedule" },
    icons: ["Clock", "Timer", "Hourglass", "CalendarDays", "CalendarCheck"],
  },
  {
    id: "money",
    title: { ar: "المال", en: "Money" },
    icons: ["Wallet", "CircleDollarSign", "Receipt"],
  },
  {
    id: "reports",
    title: { ar: "التقارير والبيانات", en: "Reports and data" },
    icons: ["ChartColumn", "ChartBar", "ChartLine", "ChartPie", "TrendingUp", "TrendingDown", "ArrowUpRight", "ArrowDownRight", "Table2", "List", "FileText", "FileSpreadsheet", "FileChartColumnIncreasing", "FileExclamationPoint", "FileHeadphone", "StickyNote", "Printer"],
  },
  {
    id: "messages",
    title: { ar: "الرسائل والوسائط", en: "Messages and media" },
    icons: ["MessageSquare", "MessagesSquare", "MessageSquareWarning", "MailCheck", "Bell", "Phone", "Smartphone", "SendHorizontal", "Paperclip", "Camera", "Mic", "Volume2", "Play", "Pause"],
  },
  {
    id: "status",
    title: { ar: "الحالة والتنبيهات", en: "Status and alerts" },
    icons: ["CircleCheck", "CheckCheck", "Info", "CircleQuestionMark", "CircleAlert", "TriangleAlert", "OctagonAlert", "CircleX", "Siren", "ShieldCheck", "ShieldAlert", "CircleDot", "LoaderCircle"],
  },
  {
    id: "safety",
    title: { ar: "السائق والسلامة", en: "Driver and safety" },
    icons: ["HeartPulse", "LifeBuoy", "Coffee", "ThumbsUp", "ThumbsDown"],
  },
  {
    id: "actions",
    title: { ar: "الإجراءات", en: "Actions" },
    icons: ["Plus", "Pencil", "Trash", "Save", "Check", "X", "Search", "SearchX", "SlidersHorizontal", "Download", "Upload", "ExternalLink", "RotateCcw", "Eye", "EyeOff", "Lock", "Delete", "Ellipsis", "Sparkles", "Zap", "LogOut"],
  },
  {
    id: "navigation",
    title: { ar: "التنقل في الواجهة", en: "Interface navigation" },
    icons: ["House", "ChevronLeft", "ChevronRight", "ChevronDown", "ChevronsUpDown", "ArrowLeft", "ArrowRight", "ArrowRightLeft", "PanelLeft"],
  },
  {
    id: "app",
    title: { ar: "التطبيق والإعدادات", en: "App and settings" },
    icons: ["Settings", "Languages", "Sun", "Moon", "Monitor", "FlaskConical"],
  },
];

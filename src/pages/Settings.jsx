import { useState } from "react";
import { useAppSettings } from "@/lib/AppSettingsContext";
import { Sun, Moon, Globe, Bell, User, Save, Shield, Activity, Database, Palette } from "lucide-react";
import { base44 } from "@/api/base44Client";

const TABS = [
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "language",   label: "Language",   icon: Globe },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "profile",    label: "Profile",    icon: User },
  { key: "activity",   label: "Activity Log", icon: Activity },
];

export default function Settings() {
  const { darkMode, toggleDark, language, changeLanguage, t } = useAppSettings();
  const [activeTab, setActiveTab] = useState("appearance");
  const [notif, setNotif] = useState({ lowStock: true, newSale: false, dailySummary: true });
  const [activityLogs, setActivityLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [profile, setProfile] = useState({ name: "", email: "" });
  const [saved, setSaved] = useState(false);

  const loadActivity = async () => {
    setLoadingLogs(true);
    const logs = await base44.entities.ActivityLog.list("-created_date", 30);
    setActivityLogs(logs);
    setLoadingLogs(false);
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
    if (key === "activity") loadActivity();
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-5 animate-slide-in max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Settings</h2>
        <p className="text-muted-foreground text-sm">Manage your app preferences</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Tabs */}
        <div className="w-48 flex-shrink-0 space-y-1">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => handleTabChange(key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left
                ${activeTab === key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 bg-card rounded-2xl border border-border p-6 shadow-sm">

          {/* Appearance */}
          {activeTab === "appearance" && (
            <div className="space-y-6">
              <h3 className="font-semibold text-foreground text-lg">Appearance</h3>
              <div>
                <label className="block text-sm font-medium text-foreground mb-3">Theme</label>
                <div className="flex gap-3">
                  {[
                    { key: false, label: "Light", icon: Sun },
                    { key: true,  label: "Dark",  icon: Moon },
                  ].map(({ key, label, icon: Icon }) => (
                    <button key={String(key)} onClick={() => { if (darkMode !== key) toggleDark(); }}
                      className={`flex-1 flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all
                        ${darkMode === key ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                      <Icon className={`w-6 h-6 ${darkMode === key ? "text-primary" : "text-muted-foreground"}`} />
                      <span className={`text-sm font-medium ${darkMode === key ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Language */}
          {activeTab === "language" && (
            <div className="space-y-6">
              <h3 className="font-semibold text-foreground text-lg">Language</h3>
              <div className="flex gap-3">
                {[
                  { key: "en", label: "English", flag: "🇬🇧" },
                  { key: "ur", label: "اردو",     flag: "🇵🇰" },
                ].map(({ key, label, flag }) => (
                  <button key={key} onClick={() => changeLanguage(key)}
                    className={`flex-1 flex items-center gap-3 p-4 rounded-xl border-2 transition-all
                      ${language === key ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                    <span className="text-2xl">{flag}</span>
                    <span className={`font-medium ${language === key ? "text-primary" : "text-muted-foreground"}`}>{label}</span>
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Changing language will update all labels and navigation text.</p>
            </div>
          )}

          {/* Notifications */}
          {activeTab === "notifications" && (
            <div className="space-y-6">
              <h3 className="font-semibold text-foreground text-lg">Notifications</h3>
              <div className="space-y-4">
                {[
                  { key: "lowStock",     label: "Low Stock Alerts",   desc: "Get notified when products are running low" },
                  { key: "newSale",      label: "New Sale Alerts",    desc: "Notify on each completed sale" },
                  { key: "dailySummary", label: "Daily Summary",      desc: "Receive a daily business summary" },
                ].map(({ key, label, desc }) => (
                  <div key={key} className="flex items-center justify-between p-4 bg-secondary/50 rounded-xl">
                    <div>
                      <p className="font-medium text-foreground text-sm">{label}</p>
                      <p className="text-muted-foreground text-xs mt-0.5">{desc}</p>
                    </div>
                    <button onClick={() => setNotif(prev => ({ ...prev, [key]: !prev[key] }))}
                      className={`relative w-11 h-6 rounded-full transition-colors ${notif[key] ? "bg-primary" : "bg-border"}`}>
                      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-all ${notif[key] ? "left-6" : "left-1"}`} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Profile */}
          {activeTab === "profile" && (
            <div className="space-y-6">
              <h3 className="font-semibold text-foreground text-lg">Profile</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Display Name</label>
                  <input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })}
                    className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="Your name" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">Email</label>
                  <input type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })}
                    className="w-full border border-border rounded-xl px-3.5 py-2.5 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/50"
                    placeholder="your@email.com" />
                </div>
                <button onClick={handleSave}
                  className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors">
                  <Save className="w-4 h-4" />
                  {saved ? "Saved!" : "Save Changes"}
                </button>
              </div>
            </div>
          )}

          {/* Activity Log */}
          {activeTab === "activity" && (
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground text-lg">Activity Log</h3>
              {loadingLogs ? (
                <div className="py-10 text-center text-muted-foreground text-sm">Loading...</div>
              ) : activityLogs.length === 0 ? (
                <div className="py-10 text-center text-muted-foreground text-sm">No activity recorded yet.</div>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {activityLogs.map(log => (
                    <div key={log.id} className="flex items-start gap-3 p-3 bg-secondary/50 rounded-xl">
                      <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Activity className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground text-sm">{log.user}</span>
                          <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full capitalize">{log.role}</span>
                          <span className="text-muted-foreground text-xs ml-auto">{new Date(log.timestamp).toLocaleString("en-PK")}</span>
                        </div>
                        <p className="text-sm text-foreground mt-0.5">{log.action}</p>
                        {log.details && <p className="text-xs text-muted-foreground mt-0.5">{log.details}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
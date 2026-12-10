import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useLang } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { base44 } from '@/api/base44Client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { motion } from 'framer-motion';
import { Settings, Globe, User, LogOut, Sun, Moon, RefreshCw } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '@/lib/constants';

export default function SettingsPage() {
  const { t, lang, setLang } = useLang();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    base44.auth.logout('/');
  };

  const handleSwitch = () => {
    base44.auth.logout('/');
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2">
        <Settings className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold">{t('settings')}</h1>
      </motion.div>

      <Card className="p-4 space-y-4">
        {/* Language */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-muted-foreground" />
            <span className="font-medium">{t('language')}</span>
          </div>
          <Select value={lang} onValueChange={setLang}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_OPTIONS.map(opt => (
                <SelectItem key={opt.id} value={opt.id}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Theme */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {theme === 'dark' ? <Moon className="w-5 h-5 text-muted-foreground" /> : <Sun className="w-5 h-5 text-muted-foreground" />}
            <span className="font-medium">{theme === 'dark' ? t('darkTheme') : t('lightTheme')}</span>
          </div>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            {theme === 'dark' ? t('lightTheme') : t('darkTheme')}
          </Button>
        </div>

        <div className="border-t border-border" />

        {/* Edit Profile */}
        <Link to="/profile">
          <Button variant="ghost" className="w-full justify-start gap-3">
            <User className="w-5 h-5" />
            {t('editProfile')}
          </Button>
        </Link>

        {/* Switch Account */}
        <Button variant="ghost" className="w-full justify-start gap-3" onClick={handleSwitch}>
          <RefreshCw className="w-5 h-5" />
          {t('switchAccount')}
        </Button>

        {/* Logout */}
        <Button variant="ghost" className="w-full justify-start gap-3 text-destructive hover:text-destructive" onClick={handleLogout}>
          <LogOut className="w-5 h-5" />
          {t('logout')}
        </Button>
      </Card>
    </div>
  );
}
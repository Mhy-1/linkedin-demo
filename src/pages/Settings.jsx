import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Database, Zap, Globe, Save, RotateCcw, Download, Upload, FileText } from 'lucide-react';
import Card from '../components/Shared/Card';
import Button from '../components/Shared/Button';
import SettingsService from '../services/settingsService';
import config from '../config';

const Settings = () => {
  const [prompts, setPrompts] = useState(() => {
    const loaded = SettingsService.getPrompts();
    console.log('📝 Loaded prompts from localStorage:', loaded);
    return loaded;
  });
  const [preferences, setPreferences] = useState(() => {
    const loaded = SettingsService.getPreferences();
    console.log('⚙️ Loaded preferences from localStorage:', loaded);
    return loaded;
  });
  const [activeTab, setActiveTab] = useState('prompts'); // prompts, preferences, system
  const [saveMessage, setSaveMessage] = useState('');

  // Show if settings were loaded from localStorage on mount
  useEffect(() => {
    const storedSettings = localStorage.getItem('linkedin_post_generator_settings');
    if (storedSettings) {
      console.log('✅ Settings found in localStorage');
    } else {
      console.log('⚠️ No saved settings found - using defaults');
    }
  }, []);

  const systemInfo = [
    { label: 'Frontend Port', value: window.location.port || '5175', icon: <Globe size={20} /> },
    { label: 'Backend URL', value: config.staticUrl, icon: <Database size={20} /> },
    { label: 'AI Model', value: 'Gemini 2.0-flash', icon: <Zap size={20} /> },
    { label: 'Database', value: 'SQLite (Local)', icon: <Database size={20} /> }
  ];

  const handleSavePrompts = () => {
    if (SettingsService.savePrompts(prompts)) {
      console.log('✅ Prompts saved to localStorage');
      console.log('📦 localStorage data:', localStorage.getItem('linkedin_post_generator_settings'));
      setSaveMessage('✅ Prompts saved successfully! (Check browser console for details)');
      setTimeout(() => setSaveMessage(''), 5000);
    } else {
      setSaveMessage('❌ Failed to save prompts');
    }
  };

  const handleResetPrompts = () => {
    if (window.confirm('Reset all prompts to default? This cannot be undone.')) {
      const defaultPrompts = SettingsService.getDefaultPrompts();
      setPrompts(defaultPrompts);
      SettingsService.savePrompts(defaultPrompts);
      setSaveMessage('Prompts reset to default');
      setTimeout(() => setSaveMessage(''), 3000);
    }
  };

  const handleSavePreferences = () => {
    if (SettingsService.savePreferences(preferences)) {
      console.log('✅ Preferences saved to localStorage');
      console.log('📦 localStorage data:', localStorage.getItem('linkedin_post_generator_settings'));
      setSaveMessage('✅ Preferences saved successfully! They will persist across page refreshes.');
      setTimeout(() => setSaveMessage(''), 5000);
    } else {
      setSaveMessage('❌ Failed to save preferences');
    }
  };

  const handleResetPreferences = () => {
    if (window.confirm('Reset all preferences to default?')) {
      const defaultPrefs = SettingsService.getDefaultPreferences();
      setPreferences(defaultPrefs);
      SettingsService.savePreferences(defaultPrefs);
      setSaveMessage('Preferences reset to default');
      setTimeout(() => setSaveMessage(''), 3000);
    }
  };

  const handleExportSettings = () => {
    SettingsService.exportSettings();
    setSaveMessage('Settings exported successfully!');
    setTimeout(() => setSaveMessage(''), 3000);
  };

  const handleImportSettings = (event) => {
    const file = event.target.files[0];
    if (file) {
      SettingsService.importSettings(file)
        .then((settings) => {
          setPrompts(settings.prompts);
          setPreferences(settings.preferences);
          setSaveMessage('Settings imported successfully!');
          setTimeout(() => setSaveMessage(''), 3000);
        })
        .catch((error) => {
          setSaveMessage('Failed to import settings: ' + error.message);
          setTimeout(() => setSaveMessage(''), 5000);
        });
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-3">
          <span className="bg-gradient-to-r from-blue-600 via-cyan-600 to-blue-600 bg-clip-text text-transparent">
            Settings
          </span>
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Customize prompts, preferences, and view system information
        </p>
      </div>

      {/* Save Message */}
      {saveMessage && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 text-green-800 px-6 py-4 rounded-2xl shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            {saveMessage}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-lg p-2 border border-gray-100">
        <nav className="flex gap-2">
          <button
            onClick={() => setActiveTab('prompts')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 ${
              activeTab === 'prompts'
                ? 'text-white shadow-lg'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
            style={activeTab === 'prompts' ? { background: 'linear-gradient(135deg, #0066cc 0%, #00b4d8 100%)' } : {}}
          >
            <FileText size={20} />
            Prompt Templates
          </button>
          <button
            onClick={() => setActiveTab('preferences')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 ${
              activeTab === 'preferences'
                ? 'text-white shadow-lg'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
            style={activeTab === 'preferences' ? { background: 'linear-gradient(135deg, #0066cc 0%, #00b4d8 100%)' } : {}}
          >
            <SettingsIcon size={20} />
            Personal Preferences
          </button>
          <button
            onClick={() => setActiveTab('system')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold text-sm transition-all duration-300 ${
              activeTab === 'system'
                ? 'text-white shadow-lg'
                : 'text-gray-600 hover:text-blue-600 hover:bg-blue-50'
            }`}
            style={activeTab === 'system' ? { background: 'linear-gradient(135deg, #0066cc 0%, #00b4d8 100%)' } : {}}
          >
            <Database size={20} />
            System Info
          </button>
        </nav>
      </div>

      {/* Prompts Tab */}
      {activeTab === 'prompts' && (
        <div className="space-y-6">
          <Card>
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Customize AI Prompts</h2>
                <p className="text-sm text-gray-600">
                  Edit the prompts used by the AI to generate and improve your LinkedIn posts.
                  Use placeholders like {'{title}'}, {'{topics}'}, {'{tone}'}, {'{content}'}, etc.
                </p>
              </div>

              {/* Generation Prompt */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Main Generation Prompt
                </label>
                <textarea
                  value={prompts.generation}
                  onChange={(e) => setPrompts({ ...prompts, generation: e.target.value })}
                  className="w-full h-64 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                  placeholder="Enter the main prompt for post generation..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  This prompt is used when generating new LinkedIn posts
                </p>
              </div>

              {/* Refinement Prompt */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Content Improvement Prompt
                </label>
                <textarea
                  value={prompts.refinement}
                  onChange={(e) => setPrompts({ ...prompts, refinement: e.target.value })}
                  className="w-full h-48 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                  placeholder="Enter the prompt for refining posts..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  This prompt is used when clicking &quot;Improve Content&quot; with feedback
                </p>
              </div>

              {/* Hashtag Prompt */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Hashtag Generation Prompt
                </label>
                <textarea
                  value={prompts.hashtags}
                  onChange={(e) => setPrompts({ ...prompts, hashtags: e.target.value })}
                  className="w-full h-40 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                  placeholder="Enter the prompt for generating hashtags..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  This prompt is used to generate relevant LinkedIn hashtags
                </p>
              </div>

              {/* Image Prompts */}
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl p-5 border-2 border-purple-200">
                <label className="block text-sm font-medium text-purple-900 mb-2 flex items-center gap-2">
                  <span className="text-2xl">🎨</span>
                  Image Generation Prompt (NEW!)
                </label>
                <p className="text-sm text-purple-800 mb-3">
                  Generate AI image prompts for Nano Banana, Midjourney, or DALL-E to create professional visuals for your LinkedIn posts.
                </p>
                <textarea
                  value={prompts.imagePrompts || ''}
                  onChange={(e) => setPrompts({ ...prompts, imagePrompts: e.target.value })}
                  className="w-full h-48 px-3 py-2 border-2 border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent font-mono text-sm"
                  placeholder="Enter the prompt for generating image prompts..."
                />
                <p className="text-xs text-purple-700 mt-2 font-medium">
                  💡 Tip: This generates copy-paste ready prompts for AI image tools like Nano Banana
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <Button onClick={handleSavePrompts} variant="primary">
                  <Save size={16} className="ml-2" />
                  Save Prompts
                </Button>
                <Button onClick={handleResetPrompts} variant="outline">
                  <RotateCcw size={16} className="ml-2" />
                  Reset to Default
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Preferences Tab */}
      {activeTab === 'preferences' && (
        <div className="space-y-6">
          <Card>
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Personal Preferences</h2>
                <p className="text-sm text-gray-600">
                  Set your default preferences to speed up post creation
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Default Language */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Language
                  </label>
                  <select
                    value={preferences.language}
                    onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="english">English</option>
                    <option value="arabic">Arabic</option>
                    <option value="mixed">Mixed (Arabic + English)</option>
                  </select>
                </div>

                {/* Default Tone */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Tone
                  </label>
                  <select
                    value={preferences.tone}
                    onChange={(e) => setPreferences({ ...preferences, tone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="professional">Professional</option>
                    <option value="friendly">Friendly</option>
                    <option value="motivational">Motivational</option>
                    <option value="educational">Educational</option>
                    <option value="storytelling">Storytelling</option>
                    <option value="thought_leadership">Thought Leadership</option>
                    <option value="conversational">Conversational</option>
                  </select>
                </div>

                {/* Default Length */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Default Post Length
                  </label>
                  <select
                    value={preferences.lengthType}
                    onChange={(e) => setPreferences({ ...preferences, lengthType: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="short">Short (100-200 words)</option>
                    <option value="medium">Medium (200-400 words)</option>
                    <option value="long">Long (400-600 words)</option>
                  </select>
                </div>

                {/* Emoji Usage */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Emoji Usage
                  </label>
                  <select
                    value={preferences.emojiUsage}
                    onChange={(e) => setPreferences({ ...preferences, emojiUsage: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="none">None</option>
                    <option value="light">Light (1-2 emojis)</option>
                    <option value="moderate">Moderate (3-5 emojis)</option>
                    <option value="heavy">Heavy (6+ emojis)</option>
                  </select>
                </div>

                {/* Hashtag Count */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Preferred Hashtag Count
                  </label>
                  <input
                    type="number"
                    min="3"
                    max="10"
                    value={preferences.hashtagCount}
                    onChange={(e) => setPreferences({ ...preferences, hashtagCount: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* CTA Style */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Call-to-Action Style
                  </label>
                  <select
                    value={preferences.ctaStyle}
                    onChange={(e) => setPreferences({ ...preferences, ctaStyle: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="question">Question</option>
                    <option value="action">Action</option>
                    <option value="discussion">Discussion</option>
                  </select>
                </div>
              </div>

              {/* Favorite Topics */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Favorite Topics / Keywords
                </label>
                <textarea
                  value={preferences.favoriteTopics}
                  onChange={(e) => setPreferences({ ...preferences, favoriteTopics: e.target.value })}
                  className="w-full h-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="SAP S/4HANA, ERP, Project Management, Software Development, Leadership..."
                />
                <p className="text-xs text-gray-500 mt-1">
                  Comma-separated list of topics you frequently write about. These can be quickly inserted when creating posts.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <Button onClick={handleSavePreferences} variant="primary">
                  <Save size={16} className="ml-2" />
                  Save Preferences
                </Button>
                <Button onClick={handleResetPreferences} variant="outline">
                  <RotateCcw size={16} className="ml-2" />
                  Reset to Default
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* System Tab */}
      {activeTab === 'system' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* System Information */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
                <SettingsIcon size={24} className="mr-2 text-blue-600" />
                System Information
              </h2>

              <div className="space-y-4">
                {systemInfo.map((item, index) => (
                  <div key={index} className="flex items-center justify-between py-2">
                    <div className="flex items-center">
                      <div className="text-blue-600 mr-3">
                        {item.icon}
                      </div>
                      <span className="text-gray-700 font-medium">{item.label}</span>
                    </div>
                    <span className="text-gray-900 bg-gray-100 px-3 py-1 rounded-lg text-sm font-mono">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-gray-200">
                <div className="text-sm text-gray-500">
                  <p><strong>Version:</strong> 1.0.0</p>
                  <p><strong>Last Updated:</strong> {new Date().toLocaleDateString()}</p>
                  <p><strong>Build:</strong> Development</p>
                </div>
              </div>
            </Card>

            {/* Import/Export */}
            <Card>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                Backup & Restore
              </h2>

              <div className="space-y-4">
                <div className="bg-blue-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-blue-900 mb-2">Export Settings</h3>
                  <p className="text-sm text-blue-800 mb-3">
                    Download your custom prompts and preferences as a JSON file for backup or sharing.
                  </p>
                  <Button onClick={handleExportSettings} variant="outline" size="small">
                    <Download size={16} className="ml-2" />
                    Export Settings
                  </Button>
                </div>

                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-green-900 mb-2">Import Settings</h3>
                  <p className="text-sm text-green-800 mb-3">
                    Restore your settings from a previously exported JSON file.
                  </p>
                  <label className="cursor-pointer">
                    <Button variant="outline" size="small" as="span">
                      <Upload size={16} className="ml-2" />
                      Import Settings
                    </Button>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportSettings}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Quick Actions
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => window.open(`${config.staticUrl}/health`, '_blank')}
                className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-left"
              >
                <div className="text-blue-600 mb-2">
                  <Database size={24} />
                </div>
                <h3 className="font-medium text-gray-900">Check Backend Health</h3>
                <p className="text-sm text-gray-600">Verify backend server status</p>
              </button>

              <button
                onClick={() => window.open(`${config.staticUrl}/api`, '_blank')}
                className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-left"
              >
                <div className="text-green-600 mb-2">
                  <Zap size={24} />
                </div>
                <h3 className="font-medium text-gray-900">API Documentation</h3>
                <p className="text-sm text-gray-600">View available API endpoints</p>
              </button>

              <button
                onClick={() => window.location.reload()}
                className="p-4 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-left"
              >
                <div className="text-purple-600 mb-2">
                  <SettingsIcon size={24} />
                </div>
                <h3 className="font-medium text-gray-900">Refresh Application</h3>
                <p className="text-sm text-gray-600">Reload the entire application</p>
              </button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Settings;

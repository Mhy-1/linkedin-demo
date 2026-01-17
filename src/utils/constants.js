// Language options
export const LANGUAGE_OPTIONS = [
  { value: 'arabic', label: 'Arabic' },
  { value: 'english', label: 'English' },
  { value: 'mixed', label: 'Mixed (Arabic + English)' }
];

// Tone options
export const TONE_OPTIONS = [
  { value: 'professional', label: 'Professional' },
  { value: 'friendly', label: 'Friendly' },
  { value: 'motivational', label: 'Motivational' },
  { value: 'educational', label: 'Educational' },
  { value: 'storytelling', label: 'Storytelling' },
  { value: 'thought_leadership', label: 'Thought Leadership' },
  { value: 'conversational', label: 'Conversational' }
];

// Main topic categories
export const TOPIC_OPTIONS = [
  // Technology & Programming
  { value: 'artificial_intelligence', label: 'Artificial Intelligence', category: 'Technology' },
  { value: 'programming', label: 'Programming & Development', category: 'Technology' },
  { value: 'data_science', label: 'Data Science', category: 'Technology' },
  { value: 'cybersecurity', label: 'Cybersecurity', category: 'Technology' },
  { value: 'blockchain', label: 'Blockchain', category: 'Technology' },
  { value: 'cloud_computing', label: 'Cloud Computing', category: 'Technology' },
  { value: 'mobile_development', label: 'Mobile Development', category: 'Technology' },
  { value: 'web_development', label: 'Web Development', category: 'Technology' },
  { value: 'software_architecture', label: 'Software Architecture', category: 'Technology' },
  { value: 'devops', label: 'DevOps & CI/CD', category: 'Technology' },

  // Enterprise Software & SAP
  { value: 'sap_consulting', label: 'SAP Consulting', category: 'SAP & Enterprise' },
  { value: 'sap_s4hana', label: 'SAP S/4HANA', category: 'SAP & Enterprise' },
  { value: 'sap_implementation', label: 'SAP Implementation', category: 'SAP & Enterprise' },
  { value: 'erp_systems', label: 'ERP Systems', category: 'SAP & Enterprise' },
  { value: 'sap_migration', label: 'SAP Migration', category: 'SAP & Enterprise' },
  { value: 'sap_integration', label: 'SAP Integration', category: 'SAP & Enterprise' },
  { value: 'sap_analytics', label: 'SAP Analytics & BI', category: 'SAP & Enterprise' },
  { value: 'sap_automation', label: 'SAP Automation', category: 'SAP & Enterprise' },
  { value: 'enterprise_software', label: 'Enterprise Software', category: 'SAP & Enterprise' },
  { value: 'system_optimization', label: 'System Optimization', category: 'SAP & Enterprise' },

  // Business & Entrepreneurship
  { value: 'entrepreneurship', label: 'Entrepreneurship', category: 'Business' },
  { value: 'startups', label: 'Startups', category: 'Business' },
  { value: 'business_strategy', label: 'Business Strategy', category: 'Business' },
  { value: 'digital_transformation', label: 'Digital Transformation', category: 'Business' },
  { value: 'project_management', label: 'Project Management', category: 'Business' },
  { value: 'innovation', label: 'Innovation', category: 'Business' },
  { value: 'finance', label: 'Finance & Investment', category: 'Business' },
  { value: 'ecommerce', label: 'E-commerce', category: 'Business' },

  // Career & Professional Development
  { value: 'career_development', label: 'Career Development', category: 'Professional' },
  { value: 'leadership', label: 'Leadership & Management', category: 'Professional' },
  { value: 'skills_development', label: 'Skills Development', category: 'Professional' },
  { value: 'networking', label: 'Professional Networking', category: 'Professional' },
  { value: 'remote_work', label: 'Remote Work', category: 'Professional' },
  { value: 'work_life_balance', label: 'Work-Life Balance', category: 'Professional' },
  { value: 'job_search', label: 'Job Search', category: 'Professional' },
  { value: 'interview_skills', label: 'Interview Skills', category: 'Professional' },

  // Marketing & Sales
  { value: 'digital_marketing', label: 'Digital Marketing', category: 'Marketing' },
  { value: 'social_media', label: 'Social Media', category: 'Marketing' },
  { value: 'content_marketing', label: 'Content Marketing', category: 'Marketing' },
  { value: 'branding', label: 'Branding', category: 'Marketing' },
  { value: 'seo', label: 'SEO', category: 'Marketing' },
  { value: 'sales_strategy', label: 'Sales Strategy', category: 'Marketing' },

  // Personal Development
  { value: 'productivity', label: 'Productivity', category: 'Personal' },
  { value: 'time_management', label: 'Time Management', category: 'Personal' },
  { value: 'learning', label: 'Learning & Development', category: 'Personal' },
  { value: 'mindset', label: 'Mindset', category: 'Personal' },
  { value: 'motivation', label: 'Motivation', category: 'Personal' },
  { value: 'success_stories', label: 'Success Stories', category: 'Personal' },

  // Industry Specific
  { value: 'healthcare', label: 'Healthcare', category: 'Industries' },
  { value: 'education', label: 'Education', category: 'Industries' },
  { value: 'manufacturing', label: 'Manufacturing', category: 'Industries' },
  { value: 'real_estate', label: 'Real Estate', category: 'Industries' },
  { value: 'consulting', label: 'Consulting', category: 'Industries' },
  { value: 'hr', label: 'Human Resources', category: 'Industries' }
];

// Length options
export const LENGTH_OPTIONS = [
  { value: 'short', label: 'Short (100-200 words)' },
  { value: 'medium', label: 'Medium (200-400 words)' },
  { value: 'long', label: 'Long (400-600 words)' },
  { value: 'custom', label: 'Custom' }
];

// Status options
export const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'refined', label: 'Refined' },
  { value: 'final', label: 'Final' }
];

// Character count thresholds
export const CHARACTER_LIMITS = {
  SHORT: { min: 0, max: 1300, status: 'warning', message: 'Too short' },
  IDEAL: { min: 1300, max: 2000, status: 'success', message: 'Perfect for LinkedIn' },
  LONG: { min: 2000, max: 3000, status: 'warning', message: 'A bit long' },
  TOO_LONG: { min: 3000, max: Infinity, status: 'error', message: 'Too long - may be cut off' }
};

// Local storage keys
export const STORAGE_KEYS = {
  DRAFT: 'linkedin_post_draft',
  SETTINGS: 'linkedin_post_settings',
  LAST_FORM_DATA: 'linkedin_post_last_form'
};
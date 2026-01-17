import React, { useState } from 'react';
import Card from '../Shared/Card';
import Input from '../Shared/Input';
import Button from '../Shared/Button';
import Dropdown from '../Shared/Dropdown';
import { LANGUAGE_OPTIONS, TONE_OPTIONS, LENGTH_OPTIONS } from '../../utils/constants';
import AIService from '../../services/aiService';
import SettingsService from '../../services/settingsService';

const PostForm = ({ onPostGenerated }) => {
  const preferences = SettingsService.getPreferences();

  // Load form data from sessionStorage or use defaults
  const [formData, setFormData] = useState(() => {
    const saved = sessionStorage.getItem('postFormData');
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      title: '',
      language: preferences.language || 'english',
      tone: preferences.tone || '',
      customTopics: '',
      lengthType: preferences.lengthType || 'medium',
      lengthMin: '',
      lengthMax: ''
    };
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInputChange = (field, value) => {
    const newData = {
      ...formData,
      [field]: value
    };
    setFormData(newData);

    // Save to sessionStorage
    sessionStorage.setItem('postFormData', JSON.stringify(newData));

    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };


  const validateForm = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length < 5) {
      newErrors.title = 'Title must be at least 5 characters';
    }

    if (!formData.tone) {
      newErrors.tone = 'Please select a tone';
    }

    if (!formData.customTopics.trim()) {
      newErrors.topics = 'Please enter topics and keywords';
    } else if (formData.customTopics.length < 3) {
      newErrors.topics = 'Topics must be at least 3 characters';
    }

    if (formData.lengthType === 'custom') {
      if (!formData.lengthMin || formData.lengthMin < 50) {
        newErrors.lengthMin = 'Minimum length must be at least 50 words';
      }
      if (!formData.lengthMax || formData.lengthMax > 2000) {
        newErrors.lengthMax = 'Maximum length must be less than 2000 words';
      }
      if (formData.lengthMin && formData.lengthMax && parseInt(formData.lengthMin) >= parseInt(formData.lengthMax)) {
        newErrors.lengthMax = 'Maximum length must be greater than minimum';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await AIService.generatePost({
        title: formData.title,
        language: formData.language,
        tone: formData.tone,
        customTopics: formData.customTopics,
        lengthType: formData.lengthType,
        lengthMin: formData.lengthType === 'custom' ? parseInt(formData.lengthMin) : null,
        lengthMax: formData.lengthType === 'custom' ? parseInt(formData.lengthMax) : null
      });

      if (response.success) {
        // Pass both the generated data and the form metadata
        onPostGenerated(response.data, {
          title: formData.title,
          tone: formData.tone,
          customTopics: formData.customTopics,
          language: formData.language,
          lengthType: formData.lengthType,
          lengthMin: formData.lengthType === 'custom' ? parseInt(formData.lengthMin) : null,
          lengthMax: formData.lengthType === 'custom' ? parseInt(formData.lengthMax) : null
        });
      } else {
        alert('Error occurred: ' + response.error?.message);
      }
    } catch (error) {
      alert('Failed to generate post: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title Input */}
        <Input
          label="Post Title *"
          value={formData.title}
          onChange={(e) => handleInputChange('title', e.target.value)}
          placeholder="Example: Best 5 Ways to Learn Programming or S/4HANA Migration Best Practices"
          required
          maxLength={200}
          showCounter
          error={errors.title}
        />

        {/* Language Selection */}
        <Dropdown
          label="Post Language"
          value={formData.language}
          onChange={(value) => handleInputChange('language', value)}
          options={LANGUAGE_OPTIONS}
          placeholder="Select post language"
          required
        />

        {/* Tone Selection */}
        <Dropdown
          label="Tone & Style"
          value={formData.tone}
          onChange={(value) => handleInputChange('tone', value)}
          options={TONE_OPTIONS}
          placeholder="Select post tone"
          required
          error={errors.tone}
        />

        {/* Topics & Keywords */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Topics & Keywords <span className="text-red-500">*</span>
            </label>
            {preferences.favoriteTopics && (
              <button
                type="button"
                onClick={() => handleInputChange('customTopics', preferences.favoriteTopics)}
                className="text-xs text-blue-600 hover:text-blue-800 underline"
              >
                Use Favorite Topics
              </button>
            )}
          </div>
          <Input
            value={formData.customTopics}
            onChange={(e) => handleInputChange('customTopics', e.target.value)}
            placeholder="Example: SAP S/4HANA, Migration, ERP, Project Management, Programming, Leadership"
            maxLength={300}
            showCounter
            error={errors.topics}
            required
          />
          <p className="text-xs text-gray-500 mt-1">
            Enter relevant topics and keywords (comma separated) - these guide the AI to create focused content
          </p>
        </div>

        {/* Length Selection */}
        <Dropdown
          label="Post Length"
          value={formData.lengthType}
          onChange={(value) => handleInputChange('lengthType', value)}
          options={LENGTH_OPTIONS}
          required
        />

        {/* Custom Length Inputs */}
        {formData.lengthType === 'custom' && (
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Min Length (words)"
              type="number"
              value={formData.lengthMin}
              onChange={(e) => handleInputChange('lengthMin', e.target.value)}
              placeholder="50"
              min="50"
              max="1000"
              error={errors.lengthMin}
            />
            <Input
              label="Max Length (words)"
              type="number"
              value={formData.lengthMax}
              onChange={(e) => handleInputChange('lengthMax', e.target.value)}
              placeholder="500"
              min="100"
              max="2000"
              error={errors.lengthMax}
            />
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            loading={loading}
            variant="primary"
            size="large"
            className="px-8"
          >
            {loading ? 'Generating Post...' : 'Generate Post'}
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default PostForm;
// Hierarchical Topics with Parent-Child Relationships and Related Suggestions
export const HIERARCHICAL_TOPICS = {
  // Technology & Software
  'sap': {
    id: 'sap',
    label: 'SAP Systems',
    icon: '💼',
    description: 'Enterprise Resource Planning with SAP',
    children: {
      's4hana': {
        id: 's4hana',
        label: 'SAP S/4HANA',
        description: 'Next-generation ERP suite',
        relatedPosts: [
          'Migration from ECC to S/4HANA',
          'S/4HANA Cloud vs On-Premise',
          'Best practices for S/4HANA implementation',
          'S/4HANA for Finance (SAP FI)',
          'S/4HANA for Supply Chain Management'
        ]
      },
      'sap_fi': {
        id: 'sap_fi',
        label: 'SAP FI (Finance)',
        description: 'Financial Accounting module',
        relatedPosts: [
          'SAP FI configuration best practices',
          'General Ledger in SAP FI',
          'Accounts Payable and Receivable',
          'Asset Accounting in SAP FI',
          'Integration between FI and CO'
        ]
      },
      'sap_mm': {
        id: 'sap_mm',
        label: 'SAP MM (Materials Management)',
        description: 'Procurement and inventory management',
        relatedPosts: [
          'Procurement process in SAP MM',
          'Inventory management best practices',
          'Vendor management in SAP',
          'Purchase order optimization',
          'Material master data management'
        ]
      },
      'sap_tm': {
        id: 'sap_tm',
        label: 'SAP TM (Transportation Management)',
        description: 'Logistics and transportation',
        relatedPosts: [
          'Transportation planning in SAP TM',
          'Freight cost management',
          'Route optimization strategies',
          'Carrier collaboration in TM',
          'Integration with warehouse management'
        ]
      },
      'sap_pp': {
        id: 'sap_pp',
        label: 'SAP PP (Production Planning)',
        description: 'Manufacturing and production',
        relatedPosts: [
          'Production planning strategies',
          'BOM and routing management',
          'Capacity planning in SAP PP',
          'Shop floor control',
          'Integration with quality management'
        ]
      },
      'sap_bw': {
        id: 'sap_bw',
        label: 'SAP BW/4HANA',
        description: 'Business intelligence and data warehousing',
        relatedPosts: [
          'Data modeling in BW/4HANA',
          'Migration from BW to BW/4HANA',
          'Real-time analytics with SAP BW',
          'Integration with SAC',
          'Performance optimization in BW'
        ]
      }
    }
  },

  'artificial_intelligence': {
    id: 'artificial_intelligence',
    label: 'Artificial Intelligence',
    icon: '🤖',
    description: 'AI, Machine Learning, and Deep Learning',
    children: {
      'claude': {
        id: 'claude',
        label: 'Claude AI',
        description: 'Anthropic\'s AI assistant',
        relatedPosts: [
          'Claude vs other AI assistants',
          'Building with Claude API',
          'Claude Code for developers',
          'Best practices for prompting Claude',
          'Enterprise applications of Claude'
        ]
      },
      'gemini': {
        id: 'gemini',
        label: 'Google Gemini',
        description: 'Google\'s multimodal AI',
        relatedPosts: [
          'Gemini Pro vs Gemini Flash',
          'Multimodal capabilities of Gemini',
          'Building apps with Gemini API',
          'Gemini in Google Workspace',
          'Gemini Nano for on-device AI'
        ]
      },
      'gpt': {
        id: 'gpt',
        label: 'GPT (OpenAI)',
        description: 'ChatGPT and GPT models',
        relatedPosts: [
          'GPT-4 vs GPT-4 Turbo',
          'Building custom GPTs',
          'OpenAI API best practices',
          'Fine-tuning GPT models',
          'Cost optimization for GPT usage'
        ]
      },
      'cursor': {
        id: 'cursor',
        label: 'Cursor AI',
        description: 'AI-powered code editor',
        relatedPosts: [
          'Cursor vs GitHub Copilot',
          'Productivity tips with Cursor',
          'Custom rules in Cursor',
          'Cursor for team collaboration',
          'Cursor keyboard shortcuts guide'
        ]
      },
      'machine_learning': {
        id: 'machine_learning',
        label: 'Machine Learning',
        description: 'ML frameworks and applications',
        relatedPosts: [
          'TensorFlow vs PyTorch comparison',
          'ML model deployment strategies',
          'Feature engineering best practices',
          'ML model monitoring and maintenance',
          'AutoML tools and frameworks'
        ]
      }
    }
  },

  'cloud_computing': {
    id: 'cloud_computing',
    label: 'Cloud Computing',
    icon: '☁️',
    description: 'Cloud platforms and services',
    children: {
      'aws': {
        id: 'aws',
        label: 'Amazon Web Services',
        description: 'AWS cloud platform',
        relatedPosts: [
          'AWS cost optimization strategies',
          'Serverless architecture on AWS',
          'AWS security best practices',
          'Multi-region deployment on AWS',
          'AWS Lambda performance tuning'
        ]
      },
      'azure': {
        id: 'azure',
        label: 'Microsoft Azure',
        description: 'Azure cloud platform',
        relatedPosts: [
          'Azure DevOps best practices',
          'Azure AD and identity management',
          'Hybrid cloud with Azure',
          'Azure cost management',
          'Azure Kubernetes Service (AKS)'
        ]
      },
      'gcp': {
        id: 'gcp',
        label: 'Google Cloud Platform',
        description: 'GCP services',
        relatedPosts: [
          'BigQuery for data analytics',
          'Cloud Run vs Cloud Functions',
          'GCP machine learning services',
          'Multi-cloud strategies with GCP',
          'GCP security and compliance'
        ]
      }
    }
  },

  'programming': {
    id: 'programming',
    label: 'Programming & Development',
    icon: '💻',
    description: 'Programming languages and frameworks',
    children: {
      'javascript': {
        id: 'javascript',
        label: 'JavaScript/TypeScript',
        description: 'Modern JS development',
        relatedPosts: [
          'React vs Vue vs Angular',
          'Next.js for production apps',
          'TypeScript best practices',
          'State management strategies',
          'Performance optimization in React'
        ]
      },
      'python': {
        id: 'python',
        label: 'Python',
        description: 'Python programming',
        relatedPosts: [
          'Python for data science',
          'FastAPI vs Flask comparison',
          'Async programming in Python',
          'Python package management',
          'Testing strategies in Python'
        ]
      },
      'golang': {
        id: 'golang',
        label: 'Go (Golang)',
        description: 'Go programming language',
        relatedPosts: [
          'Microservices architecture with Go',
          'Concurrency patterns in Go',
          'Go for high-performance systems',
          'Testing in Go projects',
          'Go vs Rust comparison'
        ]
      }
    }
  },

  'data_science': {
    id: 'data_science',
    label: 'Data Science & Analytics',
    icon: '📊',
    description: 'Data analysis and visualization',
    children: {
      'data_engineering': {
        id: 'data_engineering',
        label: 'Data Engineering',
        description: 'Building data pipelines',
        relatedPosts: [
          'Modern data stack overview',
          'Real-time data processing',
          'Data warehouse vs data lake',
          'Apache Airflow best practices',
          'dbt for data transformation'
        ]
      },
      'business_intelligence': {
        id: 'business_intelligence',
        label: 'Business Intelligence',
        description: 'BI tools and dashboards',
        relatedPosts: [
          'Power BI best practices',
          'Tableau dashboard design',
          'Self-service BI strategies',
          'BI tool comparison',
          'Data storytelling techniques'
        ]
      },
      'big_data': {
        id: 'big_data',
        label: 'Big Data',
        description: 'Large-scale data processing',
        relatedPosts: [
          'Hadoop vs Spark comparison',
          'Kafka for streaming data',
          'NoSQL database selection',
          'Data partitioning strategies',
          'Big data security'
        ]
      }
    }
  },

  'devops': {
    id: 'devops',
    label: 'DevOps & CI/CD',
    icon: '🔧',
    description: 'DevOps practices and tools',
    children: {
      'kubernetes': {
        id: 'kubernetes',
        label: 'Kubernetes',
        description: 'Container orchestration',
        relatedPosts: [
          'Kubernetes deployment strategies',
          'K8s security best practices',
          'Helm charts for package management',
          'Kubernetes monitoring and logging',
          'Service mesh with Istio'
        ]
      },
      'docker': {
        id: 'docker',
        label: 'Docker',
        description: 'Containerization',
        relatedPosts: [
          'Docker best practices',
          'Multi-stage Docker builds',
          'Docker compose for development',
          'Container security',
          'Docker vs alternatives'
        ]
      },
      'cicd': {
        id: 'cicd',
        label: 'CI/CD',
        description: 'Continuous integration and deployment',
        relatedPosts: [
          'GitHub Actions workflows',
          'Jenkins vs GitLab CI',
          'Automated testing strategies',
          'Deployment automation',
          'Blue-green vs canary deployment'
        ]
      }
    }
  },

  'cybersecurity': {
    id: 'cybersecurity',
    label: 'Cybersecurity',
    icon: '🔒',
    description: 'Security and compliance',
    children: {
      'appsec': {
        id: 'appsec',
        label: 'Application Security',
        description: 'Secure coding practices',
        relatedPosts: [
          'OWASP Top 10 vulnerabilities',
          'Security testing in CI/CD',
          'API security best practices',
          'JWT authentication guide',
          'SQL injection prevention'
        ]
      },
      'cloud_security': {
        id: 'cloud_security',
        label: 'Cloud Security',
        description: 'Securing cloud infrastructure',
        relatedPosts: [
          'Zero trust architecture',
          'Cloud IAM best practices',
          'Container security scanning',
          'Compliance in the cloud',
          'Security monitoring and alerts'
        ]
      }
    }
  }
};

// Function to get all subtopics for a parent
export const getSubtopics = (parentId) => {
  const parent = HIERARCHICAL_TOPICS[parentId];
  return parent?.children || {};
};

// Function to get related post ideas
export const getRelatedPostIdeas = (parentId, childId) => {
  const parent = HIERARCHICAL_TOPICS[parentId];
  if (!parent) return [];

  if (childId) {
    return parent.children[childId]?.relatedPosts || [];
  }

  // Return all related posts for all children
  const allRelated = [];
  Object.values(parent.children || {}).forEach(child => {
    allRelated.push(...(child.relatedPosts || []));
  });
  return allRelated.slice(0, 10); // Limit to 10
};

// Function to search topics
export const searchTopics = (query) => {
  const results = [];
  const lowerQuery = query.toLowerCase();

  Object.values(HIERARCHICAL_TOPICS).forEach(parent => {
    // Check parent
    if (parent.label.toLowerCase().includes(lowerQuery) ||
        parent.description.toLowerCase().includes(lowerQuery)) {
      results.push({ type: 'parent', ...parent });
    }

    // Check children
    Object.values(parent.children || {}).forEach(child => {
      if (child.label.toLowerCase().includes(lowerQuery) ||
          child.description.toLowerCase().includes(lowerQuery)) {
        results.push({
          type: 'child',
          parent: parent.label,
          parentId: parent.id,
          ...child
        });
      }
    });
  });

  return results;
};

// Get all parent topics for dropdown
export const getParentTopics = () => {
  return Object.values(HIERARCHICAL_TOPICS).map(topic => ({
    value: topic.id,
    label: `${topic.icon} ${topic.label}`,
    description: topic.description
  }));
};

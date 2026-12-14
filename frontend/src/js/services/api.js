import {
  demoProject,
  demoExplanations,
  demoQuestions,
  demoSessions,
  demoReport,
  demoScripts,
  demoScore
} from './demoData.js';

const API_BASE_URL = 'http://127.0.0.1:8000';

class ApiService {
  static getHeaders() {
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  static mockRequest(endpoint, options = {}) {
    const method = options.method || 'GET';
    const body = options.body ? JSON.parse(options.body) : null;

    console.log(`[Mock API Interceptor] ${method} ${endpoint}`, body);

    // 1. Project details
    if (endpoint === '/repo/projects/demo-project') {
      if (method === 'DELETE') {
        return Promise.resolve({ message: "Demo project deleted" });
      }
      return Promise.resolve(demoProject);
    }

    // 2. Project Analysis (generate and view overview)
    if (endpoint.startsWith('/repo/projects/demo-project/generate-overview')) {
      return Promise.resolve(demoProject.analysis);
    }
    if (endpoint === '/repo/projects/demo-project/analysis') {
      return Promise.resolve(demoProject.analysis);
    }

    // 3. Important files walkthrough
    if (endpoint === '/repo/projects/demo-project/important-files') {
      return Promise.resolve(demoExplanations);
    }
    if (endpoint.startsWith('/repo/projects/demo-project/important-files/generate')) {
      return Promise.resolve(demoExplanations);
    }
    if (endpoint === '/repo/code/demo-project/explain-file') {
      const filePath = body ? body.file_path : '';
      const explanation = demoExplanations.find(e => e.file_path === filePath) || demoExplanations[0];
      return Promise.resolve(explanation);
    }

    // 4. Viva Questions
    if (endpoint === '/viva/demo-project/questions') {
      const stored = localStorage.getItem('demo_questions');
      const questions = stored ? JSON.parse(stored) : demoQuestions;
      return Promise.resolve(questions);
    }
    if (endpoint.startsWith('/viva/demo-project/generate')) {
      localStorage.setItem('demo_questions', JSON.stringify(demoQuestions));
      return Promise.resolve(demoQuestions);
    }
    if (endpoint.startsWith('/viva/demo-project/questions/') && endpoint.endsWith('/learn')) {
      const parts = endpoint.split('/');
      const qId = parseInt(parts[4], 10);
      const stored = localStorage.getItem('demo_questions');
      const questions = stored ? JSON.parse(stored) : [...demoQuestions];
      const q = questions.find(item => item.id === qId);
      if (q) {
        q.is_learned = body ? body.is_learned : true;
      }
      localStorage.setItem('demo_questions', JSON.stringify(questions));
      return Promise.resolve(q || demoQuestions[0]);
    }

    // 5. Viva Evaluation & Sessions
    if (endpoint === '/viva/demo-project/evaluate-answer') {
      const qId = body ? body.question_id : 1;
      const userAns = body ? body.user_answer : '';

      const storedQ = localStorage.getItem('demo_questions');
      const questions = storedQ ? JSON.parse(storedQ) : [...demoQuestions];
      const q = questions.find(item => item.id === qId) || demoQuestions[0];
      q.is_learned = true;
      localStorage.setItem('demo_questions', JSON.stringify(questions));

      const newSession = {
        id: Date.now(),
        user_id: 1,
        project_id: 'demo-project',
        question_id: qId,
        user_answer: userAns,
        score: userAns.length > 30 ? 8 : 4,
        feedback: "This is a simulated evaluation feedback from offline demo mode.",
        correct_points: "- Highlighted core concepts from the question\n- Structured response logic",
        missing_points: "- Could expand on detailed transaction boundaries\n- Could include specific exception handling details",
        improved_answer: `Here is a high-scoring structured version of the answer: ${q.ideal_answer}`,
        confidence_feedback: "Simulated confidence feedback: Vocabulary was clear.",
        suggestion: "Read more details on the spring context lifecycle.",
        follow_up_question: q.follow_up_question || "What are other communication modes?",
        created_at: new Date().toISOString()
      };

      const storedS = localStorage.getItem('demo_sessions');
      const sessions = storedS ? JSON.parse(storedS) : [...demoSessions];
      sessions.unshift(newSession);
      localStorage.setItem('demo_sessions', JSON.stringify(sessions));

      return Promise.resolve(newSession);
    }
    if (endpoint === '/viva/demo-project/sessions') {
      const stored = localStorage.getItem('demo_sessions');
      const sessions = stored ? JSON.parse(stored) : demoSessions;
      return Promise.resolve(sessions);
    }
    if (endpoint.startsWith('/viva/session/')) {
      const parts = endpoint.split('/');
      const sId = parseInt(parts[3], 10);
      const stored = localStorage.getItem('demo_sessions');
      const sessions = stored ? JSON.parse(stored) : demoSessions;
      const session = sessions.find(s => s.id === sId) || sessions[0];
      return Promise.resolve(session);
    }
    if (endpoint === '/viva/demo-project/report') {
      const stored = localStorage.getItem('demo_sessions');
      const sessions = stored ? JSON.parse(stored) : demoSessions;
      const avg = sessions.length > 0 ? (sessions.reduce((acc, curr) => acc + curr.score, 0) / sessions.length) : 8.0;
      return Promise.resolve({
        average_score: Math.round(avg * 10) / 10,
        best_category: "Architecture & Scalability",
        weak_category: "Databases & Transactions",
        questions_attempted: sessions.length,
        improvement_areas: demoReport.improvement_areas
      });
    }

    // 6. Presentation Scripts
    if (endpoint === '/presentation/demo-project/scripts') {
      const stored = localStorage.getItem('demo_scripts');
      const scripts = stored ? JSON.parse(stored) : demoScripts;
      return Promise.resolve(scripts);
    }
    if (endpoint === '/presentation/demo-project/generate') {
      const scriptType = body ? body.script_type : '1-minute project introduction';
      const stored = localStorage.getItem('demo_scripts');
      const scripts = stored ? JSON.parse(stored) : [...demoScripts];

      let existing = scripts.find(s => s.script_type === scriptType);
      if (!existing) {
        existing = {
          id: Date.now(),
          project_id: 'demo-project',
          script_type: scriptType,
          duration: scriptType.includes('1-minute') ? '1 min' : scriptType.includes('3-minute') ? '3 mins' : scriptType.includes('5-minute') ? '5 mins' : '10 mins',
          script_content: `### Simulated Presentation Script: ${scriptType}\n\nThis is a presentation script for ${scriptType} generated in offline demo mode.`,
          created_at: new Date().toISOString()
        };
        scripts.push(existing);
        localStorage.setItem('demo_scripts', JSON.stringify(scripts));
      }
      return Promise.resolve(existing);
    }

    // 7. Project Score
    if (endpoint === '/score/demo-project') {
      const stored = localStorage.getItem('demo_score');
      const score = stored ? JSON.parse(stored) : demoScore;
      return Promise.resolve(score);
    }
    if (endpoint === '/score/demo-project/generate') {
      localStorage.setItem('demo_score', JSON.stringify(demoScore));
      return Promise.resolve(demoScore);
    }

    return Promise.reject(new Error(`Mock endpoint not implemented: ${endpoint}`));
  }

  static async request(endpoint, options = {}) {
    const activeProject = localStorage.getItem('activeProjectId');
    const isDemo = endpoint.includes('demo-project') || (endpoint.startsWith('/viva/session/') && activeProject === 'demo-project');

    if (isDemo) {
      return this.mockRequest(endpoint, options);
    }

    const url = `${API_BASE_URL}${endpoint}`;
    const headers = this.getHeaders();

    const config = {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      let data = null;

      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      }

      if (!response.ok) {
        const errorMessage = data && data.detail ? data.detail : 'Request failed';
        const err = new Error(errorMessage);
        err.status = response.status;
        throw err;
      }

      return data;
    } catch (error) {
      console.error(`API Error on ${endpoint}:`, error);
      throw error;
    }
  }

  static get(endpoint) {
    return this.request(endpoint, { method: 'GET' });
  }

  static post(endpoint, body) {
    return this.request(endpoint, {
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  static patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  static delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

export default ApiService;

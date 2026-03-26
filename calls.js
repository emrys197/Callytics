import supabase from './_supabase.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('calls')
        .select('*')
        .order('date', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { agent, score, risk, professionalism, strengths, improvements, coaching } = req.body;
      
      const date = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from('calls')
        .insert({
          agent: agent || 'New Agent',
          score: score || 82,
          risk: risk || 'Medium',
          professionalism: professionalism || 85,
          date: date,
          strengths: strengths || '[]',
          improvements: improvements || '[]',
          coaching: coaching || '[]'
        })
        .select()
        .single();
      
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'ID required' });
      
      const { error } = await supabase
        .from('calls')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('API error:', err);
    res.status(500).json({ error: err.message });
  }
}

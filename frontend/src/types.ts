export type Module = { id: number; name: string; icon: string };
export type Complaint = {
  complaint_id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  created_at: string;
};
export type AIResult = {
  suggested_category: string;
  confidence: number;
  risk: string;
  extracted: { urls: string[]; phone_numbers: string[]; amounts: string[] };
  note: string;
};

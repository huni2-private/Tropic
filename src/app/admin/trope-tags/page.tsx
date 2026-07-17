"use client";
// Design Ref: §5.4 어드민 태그 승인 — Ant Design Table
import { useEffect, useState } from "react";
import { Table, Button, Space, Tag, message } from "antd";
import type { TropeTag } from "@/domain/trope-tag";

export default function AdminTropeTagsPage() {
  const [tags, setTags] = useState<TropeTag[]>([]);
  const [loading, setLoading] = useState(false);

  function refetch() {
    setLoading(true);
    fetch("/api/admin/trope-tags/pending")
      .then((res) => res.json())
      .then((json) => setTags(json.data ?? []))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    refetch();
  }, []);

  async function handleApprove(id: string) {
    const res = await fetch(`/api/admin/trope-tags/${id}/approve`, { method: "POST" });
    const json = await res.json();
    if (json.error) {
      message.error(json.error.message);
      return;
    }
    message.success("승인했습니다.");
    refetch();
  }

  async function handleReject(id: string) {
    const res = await fetch(`/api/admin/trope-tags/${id}/reject`, { method: "POST" });
    const json = await res.json();
    if (json.error) {
      message.error(json.error.message);
      return;
    }
    message.success("거부했습니다.");
    refetch();
  }

  return (
    <div style={{ padding: 24 }}>
      <h1 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>트로프 태그 승인 대기</h1>
      <Table
        rowKey="id"
        loading={loading}
        dataSource={tags}
        columns={[
          { title: "태그명", dataIndex: "name" },
          {
            title: "상태",
            dataIndex: "status",
            render: (status: string) => <Tag color="orange">{status}</Tag>,
          },
          {
            title: "제안일",
            dataIndex: "createdAt",
            render: (value: string) => new Date(value).toLocaleDateString("ko-KR"),
          },
          {
            title: "액션",
            render: (_: unknown, record: TropeTag) => (
              <Space>
                <Button type="primary" size="small" onClick={() => handleApprove(record.id)}>
                  승인
                </Button>
                <Button danger size="small" onClick={() => handleReject(record.id)}>
                  거부
                </Button>
              </Space>
            ),
          },
        ]}
      />
    </div>
  );
}

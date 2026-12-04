"use client";

import * as React from "react";
import { Check, Mail, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface MessageItem {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export default function AdminInboxPage() {
  const [messages, setMessages] = React.useState<MessageItem[]>([]);
  const [loading, setLoading] = React.useState(true);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/messages");
      if (res.ok) {
        const json = await res.json();
        setMessages(json.messages ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch("/api/admin/messages")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setMessages(json.messages ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function toggleRead(item: MessageItem) {
    await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, read: !item.read }),
    });
    load();
  }

  async function remove(id: string) {
    await fetch("/api/admin/messages", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Contact Inbox</h1>
        <p className="text-sm text-[var(--muted-foreground)] mt-1">
          Messages submitted via the public portfolio contact form.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Messages ({messages.length})</CardTitle>
          <CardDescription>Newest messages first.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-[var(--muted-foreground)]">Loading...</p>
          ) : messages.length === 0 ? (
            <p className="text-sm text-[var(--muted-foreground)]">
              No messages yet.
            </p>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-[var(--border)] p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[var(--accent)]" />
                      <span className="font-semibold text-sm">{m.name}</span>
                      <a
                        href={`mailto:${m.email}`}
                        className="text-xs text-[var(--muted-foreground)] hover:underline"
                      >
                        {m.email}
                      </a>
                      {!m.read && <Badge variant="warning">Unread</Badge>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--muted-foreground)]">
                        {new Date(m.createdAt).toLocaleString()}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleRead(m)}
                      >
                        <Check className="h-3.5 w-3.5" />
                        {m.read ? "Mark Unread" : "Mark Read"}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Delete message"
                        onClick={() => remove(m.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--foreground)] whitespace-pre-wrap">
                    {m.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

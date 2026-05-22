"use client";

import { useState } from "react";
import Navbar from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import ConnectCreatorForm from "./ConnectCreatorForm";

export default function CreateCampaignPage() {
  const router = useRouter();
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);

    setTimeout(() => {
      router.push("/dashboard");
    }, 2000);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full text-center p-8 space-y-6 animate-in zoom-in-95 duration-500">
          <CheckCircle2 className="h-16 w-16 text-green-500 mx-auto" />
          <div className="space-y-2">
            <h2 className="text-2xl font-bold text-slate-900">
              Campaign Created!
            </h2>
            <p className="text-slate-500">
              Your campaign is live and open for bids from creators across SA.
              Redirecting you to your dashboard...
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-12">
        <div className="max-w-5xl mx-auto space-y-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="gap-2 text-slate-500"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Search
          </Button>

          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr]">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="border-b bg-white p-8">
                <div className="space-y-2">
                  <CardTitle className="text-3xl font-bold">
                    Launch a Campaign
                  </CardTitle>
                  <CardDescription>
                    Define your brief and budget to start receiving bids from
                    qualified South African creators.
                  </CardDescription>
                </div>
              </CardHeader>

              <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-8">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Campaign Name</Label>
                      <Input
                        id="name"
                        placeholder="e.g., Summer Refresh Launch"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="objective">Objective</Label>
                      <Select defaultValue="Awareness">
                        <SelectTrigger>
                          <SelectValue placeholder="Select objective" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Awareness">
                            Brand Awareness
                          </SelectItem>
                          <SelectItem value="Traffic">
                            Website Traffic
                          </SelectItem>
                          <SelectItem value="Sales">
                            Direct Sales / Conversions
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="budget">Budget Range (ZAR)</Label>
                      <Input
                        id="budget"
                        placeholder="e.g., R15,000 - R50,000"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="platform">Primary Platform</Label>
                      <Select defaultValue="TikTok">
                        <SelectTrigger>
                          <SelectValue placeholder="Select platform" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="TikTok">TikTok</SelectItem>
                          <SelectItem value="Instagram">Instagram</SelectItem>
                          <SelectItem value="YouTube">YouTube</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="brief">Content Brief</Label>
                    <Textarea
                      id="brief"
                      placeholder="Tell creators exactly what you're looking for... Mention if you require specific regional presence (e.g. Limpopo, Eastern Cape)."
                      className="min-h-[150px]"
                      required
                    />
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="deliverables">Key Deliverables</Label>
                      <Input
                        id="deliverables"
                        placeholder="e.g., 1x TikTok Reel, 2x Stories"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="timeline">Timeline</Label>
                      <Input
                        id="timeline"
                        placeholder="e.g., Next 30 days"
                        required
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t flex flex-col sm:flex-row gap-4 justify-end">
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => router.back()}
                    >
                      Cancel
                    </Button>

                    <Button
                      type="submit"
                      className="h-12 px-8 bg-primary hover:bg-primary/90 text-white font-bold"
                    >
                      Launch Campaign
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="border-b bg-white p-6">
                  <CardTitle className="text-xl font-semibold">
                    Connect a Creator
                  </CardTitle>
                  <CardDescription>
                    Add a creator account and trigger a sync job to ingest posts
                    into Firestore.
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-6">
                  <ConnectCreatorForm />
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
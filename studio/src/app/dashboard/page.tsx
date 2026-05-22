"use client"

import { useState } from "react"
import Navbar from "@/components/navbar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Eye, Heart, MessageSquare, Clock, UserCheck, TrendingUp, Sparkles, Loader2, BarChart3, Users } from "lucide-react"
import Image from "next/image"
import { estimatedEngagementForBids, EstimatedEngagementForBidsOutput } from "@/ai/flows/ai-estimated-engagement-for-bids"
import { useToast } from "@/hooks/use-toast"
import Link from "next/link"

export default function Dashboard() {
  const [predictions, setPredictions] = useState<Record<number, EstimatedEngagementForBidsOutput | 'loading'>>({})
  const { toast } = useToast()

  const handlePredict = async (i: number) => {
    setPredictions(prev => ({ ...prev, [i]: 'loading' }))
    try {
      const result = await estimatedEngagementForBids({
        creatorProfileSummary: "Alex Thorne, Fashion & Lifestyle creator with 85k followers based in Johannesburg.",
        referencedCampaignSummary: "A recent Instagram reel for a retail brand achieving 100k views and 5% engagement.",
        newCampaignContext: "Summer skincare campaign for mineral sunscreen, targeting active lifestyle enthusiasts."
      })
      setPredictions(prev => ({ ...prev, [i]: result }))
    } catch (err) {
      console.error("Prediction failed", err)
      setPredictions(prev => {
        const next = { ...prev }
        delete next[i]
        return next
      })
      toast({
        variant: "destructive",
        title: "AI Analysis Failed",
        description: "Could not generate engagement prediction at this time.",
      })
    }
  }

  const handleDetailedStats = () => {
    toast({
      title: "Detailed Analytics",
      description: "This feature is currently being populated with real-time scraping data.",
    })
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="container mx-auto px-4 py-8">
        <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Campaign Dashboard</h1>
            <p className="text-slate-500">Manage your active influencer collaborations and new bids across South Africa.</p>
          </div>
          <div className="flex gap-4">
            <div className="bg-white p-4 rounded-xl border flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Spent</p>
                <p className="text-xl font-bold text-slate-900">R125,450</p>
              </div>
            </div>
          </div>
        </header>

        <Tabs defaultValue="active" className="space-y-6">
          <TabsList className="bg-white border p-1 rounded-xl">
            <TabsTrigger value="active" className="rounded-lg px-8">Active Campaigns</TabsTrigger>
            <TabsTrigger value="bids" className="rounded-lg px-8">New Bids (12)</TabsTrigger>
            <TabsTrigger value="history" className="rounded-lg px-8">History</TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {[1, 2].map((i) => (
              <Card key={i} className="overflow-hidden border-slate-200">
                <div className="p-6 flex flex-col md:flex-row gap-6">
                  <div className="relative h-24 w-24 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
                    <Image src={`https://picsum.photos/seed/dash${i}/200/200`} alt="Campaign" fill className="object-cover" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">Summer Skincare Push</h3>
                      <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none">Active</Badge>
                    </div>
                    <p className="text-sm text-slate-500 max-w-xl">Objective: Brand awareness for the new mineral sunscreen line. Focusing on outdoor lifestyle creators in coastal and inland regions.</p>
                    <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-400 pt-2">
                      <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Ends in 14 days</span>
                      <span className="flex items-center gap-1.5"><UserCheck className="h-3.5 w-3.5" /> 3 Influencers joined</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2 justify-center">
                    <Button variant="outline" size="sm" className="gap-2" onClick={handleDetailedStats}>
                      <BarChart3 className="h-4 w-4" /> View Detailed Stats
                    </Button>
                    <Button size="sm" className="gap-2" asChild>
                      <Link href="/campaigns/create">
                        <Users className="h-4 w-4" /> Manage Creators
                      </Link>
                    </Button>
                  </div>
                </div>
                <div className="bg-slate-50 px-6 py-4 border-t flex items-center justify-between">
                  <div className="flex gap-8">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Eye className="h-4 w-4 text-slate-400" />
                      <span className="text-sm font-bold">452k <span className="text-xs font-normal text-slate-400">reach</span></span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Heart className="h-4 w-4 text-slate-400" />
                      <span className="text-sm font-bold">32.1k <span className="text-xs font-normal text-slate-400">likes</span></span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-400 font-medium">Updated 2 hours ago</div>
                </div>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="bids" className="grid md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="hover:shadow-md transition-shadow">
                <CardHeader className="flex flex-row items-center gap-4 pb-4">
                  <div className="relative h-12 w-12 rounded-full overflow-hidden border">
                    <Image src={`https://picsum.photos/seed/bidder${i}/100/100`} alt="Creator" fill className="object-cover" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-base font-bold">Alex Thorne</CardTitle>
                    <CardDescription className="text-xs">Fashion & Lifestyle • 85k followers</CardDescription>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">R8,500</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Proposed</p>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-3 bg-slate-50 rounded-lg text-sm text-slate-600 border border-slate-100">
                    "I loved your recent campaign brief. I can recreate a high-performing aesthetic similar to my Woolies work which got 5% engagement."
                  </div>
                  
                  {predictions[i] === 'loading' ? (
                    <div className="p-4 bg-primary/5 rounded-lg flex items-center justify-center gap-2 text-primary text-sm">
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing potential ROI...
                    </div>
                  ) : predictions[i] ? (
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 space-y-2 animate-in fade-in slide-in-from-top-2">
                      <div className="flex items-center gap-2 text-blue-700 font-bold text-xs uppercase tracking-wider">
                        <Sparkles className="h-3 w-3" /> AI Engagement Prediction
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <p className="text-slate-400">Est. Likes</p>
                          <p className="font-bold">{(predictions[i] as EstimatedEngagementForBidsOutput).estimatedEngagement.minLikes} - {(predictions[i] as EstimatedEngagementForBidsOutput).estimatedEngagement.maxLikes}</p>
                        </div>
                        <div>
                          <p className="text-slate-400">Confidence</p>
                          <p className="font-bold">{(predictions[i] as EstimatedEngagementForBidsOutput).confidenceScore}%</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-blue-600 italic">{(predictions[i] as EstimatedEngagementForBidsOutput).rationale}</p>
                    </div>
                  ) : (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="w-full gap-2 border-dashed border-primary/40 text-primary hover:bg-primary/5"
                      onClick={() => handlePredict(i)}
                    >
                      <Sparkles className="h-3 w-3" /> Predict Performance with AI
                    </Button>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <Button size="sm" className="flex-1 bg-primary text-white" onClick={() => toast({ title: "Bid Accepted", description: "You have successfully accepted Alex Thorne's bid."})}>Accept Bid</Button>
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => toast({ title: "Proof of Work", description: "This feature will open the creator's verified portfolio."})}>View Proof of Work</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

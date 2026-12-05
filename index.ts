import express from "express";
import { z } from "zod";
import { GoogleGenAI  } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const StepGraph = z.array(z.object({
    id: z.string(),
    prompt: z.string(),
    dependsOn: z.array(z.string()).optional()
}));

type StepGraph = z.infer<typeof StepGraph>;

const CreateWorkflowSchema = z.object({
    workflowId: z.string(),
    steps: StepGraph
});

const CreateWorkflowResponse = z.object({
    results: z.array(z.object({
        id: z.string(),
        result: z.string()
    }))
});

const app = express();
app.use(express.json());

app.post("/workflow", async (req, res) => {
    const workflow = req.body.workflow;
    const { success, data } = CreateWorkflowSchema.safeParse(workflow);

    if (!success) {
        return res.status(411).json({
            message: "incorrect inputs"
        });
    }
    const result = await resolveGraph(data.steps);

    res.json({
        result
    });
});

function resolveGraph(graph: StepGraph): Promise<{ result: string, id: string }[]> {
    return new Promise(async (resolve) => {
        if (!graph.length) {
            resolve([]);
            return;
        }

        const canResolveNow = graph.filter(step => !step.dependsOn || step.dependsOn.length === 0);
        const promises = canResolveNow.map(node => runAgent(node.prompt));
        const results = await Promise.all(promises);

        graph = graph.map(g => {
            if (g.dependsOn) {
                return {
                    ...g,
                    dependsOn: g.dependsOn.filter(id => !canResolveNow.map(x => x.id).includes(id))
                }
            }
            else {
                return g; 
            }
        }).filter(node => !canResolveNow.map(x => x.id).includes(node.id));
        resolve([...results.map((r, index) => ({
            result: r.result!,
            id: canResolveNow[index]?.id!
        })), ...await resolveGraph(graph)]);
    });
}

function runAgent(prompt: string): Promise<{ result: string }> {
    console.log(`Ran prompt: ${prompt}`);
    return new Promise(async (resolve) => {
        const response = await ai.interactions.create({
            model: "gemini-3.8-flash",
            input: prompt
        });
        const text = response.output_text!;

        resolve({
            result: text
        });
    });
}

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
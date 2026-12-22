
#ifndef MAX_HEAP_H
#define MAX_HEAP_H

#include <vector>
#include <algorithm>
#include <stdexcept>
#include "Scoring.h"

using namespace std;

class MaxHeap {
private:
    vector<Candidate> heap;

    // Higher score wins; smaller ID breaks ties
    bool higherPriority(const Candidate& a,
                        const Candidate& b) {
        if (a.score != b.score) {
            return a.score > b.score;
        }

        return a.id < b.id;
    }

    void heapifyUp(int index) {
        while (index > 0) {
            int parent = (index - 1) / 2;

            if (!higherPriority(heap[index], heap[parent])) {
                break;
            }

            swap(heap[index], heap[parent]);
            index = parent;
        }
    }

    void heapifyDown(int index) {
        int n = (int)heap.size();

        while (true) {
            int left = 2 * index + 1;
            int right = 2 * index + 2;
            int largest = index;

            if (left < n &&
                higherPriority(heap[left], heap[largest])) {
                largest = left;
            }

            if (right < n &&
                higherPriority(heap[right], heap[largest])) {
                largest = right;
            }

            if (largest == index) {
                break;
            }

            swap(heap[index], heap[largest]);
            index = largest;
        }
    }

public:
    void insert(const Candidate& candidate) {
        heap.push_back(candidate);
        heapifyUp((int)heap.size() - 1);
    }

    bool empty() const {
        return heap.empty();
    }

    int size() const {
        return (int)heap.size();
    }

    Candidate extractMax() {
        if (heap.empty()) {
            throw runtime_error("Cannot extract from empty heap");
        }

        Candidate top = heap[0];

        heap[0] = heap.back();
        heap.pop_back();

        if (!heap.empty()) {
            heapifyDown(0);
        }

        return top;
    }

    vector<Candidate> getTopK(int k) {
        vector<Candidate> result;

        while (k > 0 && !heap.empty()) {
            result.push_back(extractMax());
            k--;
        }

        return result;
    }
};

#endif

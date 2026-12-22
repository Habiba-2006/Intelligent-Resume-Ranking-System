
#ifndef MERGE_SORT_H
#define MERGE_SORT_H

#include <vector>
#include "Scoring.h"

using namespace std;

// Compare two candidates
bool comesBefore(const Candidate& a, const Candidate& b) {
    if (a.score != b.score) {
        return a.score > b.score;
    }

    // Smaller ID wins when scores are equal
    return a.id < b.id;
}

// Merge two sorted halves
void mergeCandidates(
    vector<Candidate>& candidates,
    int left,
    int mid,
    int right
) {
    vector<Candidate> first;
    vector<Candidate> second;

    for (int i = left; i <= mid; i++) {
        first.push_back(candidates[i]);
    }

    for (int i = mid + 1; i <= right; i++) {
        second.push_back(candidates[i]);
    }

    int i = 0;
    int j = 0;
    int k = left;

    while (i < (int)first.size() &&
           j < (int)second.size()) {

        if (comesBefore(first[i], second[j])) {
            candidates[k] = first[i];
            i++;
        }
        else {
            candidates[k] = second[j];
            j++;
        }

        k++;
    }

    // Copy remaining candidates
    while (i < (int)first.size()) {
        candidates[k] = first[i];
        i++;
        k++;
    }

    while (j < (int)second.size()) {
        candidates[k] = second[j];
        j++;
        k++;
    }
}

// Recursive Merge Sort
void mergeSort(
    vector<Candidate>& candidates,
    int left,
    int right
) {
    if (left >= right) {
        return;
    }

    int mid = left + (right - left) / 2;

    mergeSort(candidates, left, mid);
    mergeSort(candidates, mid + 1, right);

    mergeCandidates(candidates, left, mid, right);
}

#endif

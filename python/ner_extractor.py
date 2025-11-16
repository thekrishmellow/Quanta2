"""
Named Entity Recognition Module using GLiNER
Provides flexible, generalist NER without requiring specific model training
"""

import logging
from typing import List, Dict, Any, Optional
import re

logger = logging.getLogger(__name__)

class NERExtractor:
    """
    Named Entity Recognition using GLiNER (Generalist and Lightweight NER)
    Supports multi-domain entity extraction with pre-trained transformer models
    """
    
    def __init__(self, model_name: str = "urchade/gliner_multi_pii-v1"):
        """
        Initialize NER extractor with GLiNER model
        
        Args:
            model_name: GLiNER model from HuggingFace
                - gliner_multi_pii-v1: PII entities (names, emails, phones, etc)
                - gliner_multi: General entities (person, org, location, etc)
                - gliner_small: Lightweight version
        """
        self.model_name = model_name
        self.model = None
        self.use_gliner = False
        self.use_spacy = False
        
        # Try to load GLiNER first
        try:
            from gliner import GLiNER
            logger.info(f"Loading GLiNER model: {model_name}")
            self.model = GLiNER.from_pretrained(model_name)
            self.use_gliner = True
            logger.info("✓ GLiNER model loaded successfully")
        except Exception as e:
            logger.warning(f"GLiNER not available: {e}")
            
            # Fallback to spaCy
            try:
                import spacy
                logger.info("Attempting to load spaCy model...")
                self.model = spacy.load("en_core_web_sm")
                self.use_spacy = True
                logger.info("✓ spaCy model loaded successfully")
            except Exception as e2:
                logger.warning(f"spaCy not available: {e2}")
                logger.info("Using regex-based entity extraction")
    
    def extract_entities(
        self, 
        text: str, 
        entity_types: Optional[List[str]] = None,
        threshold: float = 0.5
    ) -> List[Dict[str, Any]]:
        """
        Extract named entities from text
        
        Args:
            text: Input text to analyze
            entity_types: List of entity types to extract (GLiNER only)
                Examples: ["person", "organization", "location", "email", 
                          "phone", "date", "amount", "product", "company"]
            threshold: Confidence threshold (0.0-1.0)
        
        Returns:
            List of entities with type, text, start, end, score
        """
        if not text or not text.strip():
            return []
        
        # Default entity types for GLiNER
        if entity_types is None:
            entity_types = [
                "person", "organization", "company", "location", 
                "email", "phone", "date", "time", "money", "amount",
                "product", "address", "url", "invoice_number",
                "order_id", "customer_id", "account_number"
            ]
        
        entities = []
        
        if self.use_gliner:
            entities = self._extract_with_gliner(text, entity_types, threshold)
        elif self.use_spacy:
            entities = self._extract_with_spacy(text)
        else:
            entities = self._extract_with_regex(text)
        
        return entities
    
    def _extract_with_gliner(
        self, 
        text: str, 
        entity_types: List[str],
        threshold: float
    ) -> List[Dict[str, Any]]:
        """Extract entities using GLiNER model"""
        try:
            # GLiNER predict_entities returns list of entities
            entities_raw = self.model.predict_entities(
                text, 
                entity_types, 
                threshold=threshold
            )
            
            entities = []
            for ent in entities_raw:
                entities.append({
                    "type": ent.get("label", "UNKNOWN"),
                    "text": ent.get("text", ""),
                    "start": ent.get("start", 0),
                    "end": ent.get("end", 0),
                    "score": ent.get("score", 0.0),
                    "method": "gliner"
                })
            
            logger.info(f"GLiNER extracted {len(entities)} entities")
            return entities
            
        except Exception as e:
            logger.error(f"GLiNER extraction failed: {e}")
            return self._extract_with_regex(text)
    
    def _extract_with_spacy(self, text: str) -> List[Dict[str, Any]]:
        """Extract entities using spaCy NER"""
        try:
            doc = self.model(text)
            entities = []
            
            for ent in doc.ents:
                entities.append({
                    "type": ent.label_,
                    "text": ent.text,
                    "start": ent.start_char,
                    "end": ent.end_char,
                    "score": 1.0,  # spaCy doesn't provide scores
                    "method": "spacy"
                })
            
            logger.info(f"spaCy extracted {len(entities)} entities")
            return entities
            
        except Exception as e:
            logger.error(f"spaCy extraction failed: {e}")
            return self._extract_with_regex(text)
    
    def _extract_with_regex(self, text: str) -> List[Dict[str, Any]]:
        """
        Fallback: Extract entities using regex patterns
        Supports: emails, phones, URLs, dates, amounts, IDs
        """
        entities = []
        
        # Email addresses
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        for match in re.finditer(email_pattern, text):
            entities.append({
                "type": "email",
                "text": match.group(),
                "start": match.start(),
                "end": match.end(),
                "score": 1.0,
                "method": "regex"
            })
        
        # Phone numbers (various formats)
        phone_patterns = [
            r'\b\+?1?[-.]?\(?([0-9]{3})\)?[-.]?([0-9]{3})[-.]?([0-9]{4})\b',
            r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b',
            r'\b\+\d{1,3}[-.]?\d{3,4}[-.]?\d{3,4}[-.]?\d{3,4}\b'
        ]
        for pattern in phone_patterns:
            for match in re.finditer(pattern, text):
                entities.append({
                    "type": "phone",
                    "text": match.group(),
                    "start": match.start(),
                    "end": match.end(),
                    "score": 0.9,
                    "method": "regex"
                })
        
        # URLs
        url_pattern = r'https?://(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&/=]*)'
        for match in re.finditer(url_pattern, text):
            entities.append({
                "type": "url",
                "text": match.group(),
                "start": match.start(),
                "end": match.end(),
                "score": 1.0,
                "method": "regex"
            })
        
        # Dates (various formats)
        date_patterns = [
            r'\b\d{4}-\d{2}-\d{2}\b',  # 2024-01-15
            r'\b\d{2}/\d{2}/\d{4}\b',  # 01/15/2024
            r'\b\d{2}-\d{2}-\d{4}\b',  # 01-15-2024
            r'\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? \d{4}\b'  # Jan 15, 2024
        ]
        for pattern in date_patterns:
            for match in re.finditer(pattern, text, re.IGNORECASE):
                entities.append({
                    "type": "date",
                    "text": match.group(),
                    "start": match.start(),
                    "end": match.end(),
                    "score": 0.9,
                    "method": "regex"
                })
        
        # Money/amounts
        amount_patterns = [
            r'\$\s?\d{1,3}(?:,\d{3})*(?:\.\d{2})?',  # $1,234.56
            r'\b\d{1,3}(?:,\d{3})*(?:\.\d{2})?\s?(?:USD|EUR|GBP|INR)\b',  # 1234.56 USD
        ]
        for pattern in amount_patterns:
            for match in re.finditer(pattern, text):
                entities.append({
                    "type": "money",
                    "text": match.group(),
                    "start": match.start(),
                    "end": match.end(),
                    "score": 0.95,
                    "method": "regex"
                })
        
        # Invoice/Order IDs
        id_patterns = [
            r'\b(?:INV|ORDER|ORD|PO|SO)[-#]?\d{4,}\b',  # INV-2024-001
            r'\b[A-Z]{2,4}-\d{4,}\b',  # ABC-12345
        ]
        for pattern in id_patterns:
            for match in re.finditer(pattern, text, re.IGNORECASE):
                entities.append({
                    "type": "invoice_number",
                    "text": match.group(),
                    "start": match.start(),
                    "end": match.end(),
                    "score": 0.85,
                    "method": "regex"
                })
        
        # Remove duplicates (keep highest score)
        unique_entities = {}
        for ent in entities:
            key = (ent["start"], ent["end"])
            if key not in unique_entities or ent["score"] > unique_entities[key]["score"]:
                unique_entities[key] = ent
        
        entities = list(unique_entities.values())
        entities.sort(key=lambda x: x["start"])
        
        logger.info(f"Regex extracted {len(entities)} entities")
        return entities
    
    def extract_relationships(
        self, 
        entities: List[Dict[str, Any]], 
        text: str
    ) -> List[Dict[str, Any]]:
        """
        Extract relationships between entities
        
        Args:
            entities: List of extracted entities
            text: Original text
        
        Returns:
            List of relationships with type, source, target
        """
        relationships = []
        
        # Find entities that appear close to each other (within 50 chars)
        for i, ent1 in enumerate(entities):
            for ent2 in entities[i+1:]:
                distance = ent2["start"] - ent1["end"]
                
                if 0 < distance < 50:
                    # Infer relationship based on entity types
                    rel_type = self._infer_relationship(ent1["type"], ent2["type"])
                    
                    if rel_type:
                        relationships.append({
                            "type": rel_type,
                            "source": ent1,
                            "target": ent2,
                            "distance": distance,
                            "context": text[ent1["start"]:ent2["end"]]
                        })
        
        return relationships
    
    def _infer_relationship(self, type1: str, type2: str) -> Optional[str]:
        """Infer relationship type based on entity types"""
        
        relationship_rules = {
            ("person", "email"): "has_email",
            ("person", "phone"): "has_phone",
            ("person", "organization"): "works_at",
            ("person", "company"): "works_at",
            ("organization", "location"): "located_in",
            ("company", "location"): "located_in",
            ("invoice_number", "amount"): "has_amount",
            ("invoice_number", "date"): "issued_on",
            ("person", "address"): "lives_at",
            ("order_id", "amount"): "has_total",
            ("product", "amount"): "costs",
        }
        
        # Check both directions
        rel = relationship_rules.get((type1, type2))
        if rel:
            return rel
        
        rel = relationship_rules.get((type2, type1))
        if rel:
            return rel
        
        return None
    
    def get_entity_summary(self, entities: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Generate summary statistics for extracted entities
        
        Args:
            entities: List of extracted entities
        
        Returns:
            Summary with counts by type, methods used, etc.
        """
        summary = {
            "total_entities": len(entities),
            "by_type": {},
            "by_method": {},
            "high_confidence": 0,
            "unique_types": set()
        }
        
        for ent in entities:
            # Count by type
            ent_type = ent["type"]
            summary["by_type"][ent_type] = summary["by_type"].get(ent_type, 0) + 1
            summary["unique_types"].add(ent_type)
            
            # Count by method
            method = ent.get("method", "unknown")
            summary["by_method"][method] = summary["by_method"].get(method, 0) + 1
            
            # Count high confidence (>0.8)
            if ent.get("score", 0) > 0.8:
                summary["high_confidence"] += 1
        
        summary["unique_types"] = list(summary["unique_types"])
        
        return summary


def test_ner():
    """Test function for NER extractor"""
    
    test_text = """
    Invoice Number: INV-2024-001
    Date: November 15, 2024
    
    Bill To:
    John Smith
    Email: john.smith@example.com
    Phone: +1-555-123-4567
    Address: 123 Main St, San Francisco, CA 94102
    
    Company: Acme Corporation
    Website: https://www.acme-corp.com
    
    Item: Premium Widget
    Amount: $1,250.00
    Tax: $125.00
    Total: $1,375.00
    
    Payment due by: December 15, 2024
    """
    
    print("=" * 60)
    print("Testing NER Extractor")
    print("=" * 60)
    
    # Initialize extractor
    extractor = NERExtractor()
    
    # Extract entities
    entities = extractor.extract_entities(test_text)
    
    print(f"\n✓ Extracted {len(entities)} entities:\n")
    
    for ent in entities:
        print(f"  [{ent['type']:15s}] {ent['text']:30s} (score: {ent['score']:.2f}, method: {ent['method']})")
    
    # Extract relationships
    relationships = extractor.extract_relationships(entities, test_text)
    
    print(f"\n✓ Found {len(relationships)} relationships:\n")
    
    for rel in relationships:
        print(f"  {rel['source']['text']} --[{rel['type']}]--> {rel['target']['text']}")
    
    # Get summary
    summary = extractor.get_entity_summary(entities)
    
    print(f"\n✓ Summary:")
    print(f"  Total entities: {summary['total_entities']}")
    print(f"  High confidence: {summary['high_confidence']}")
    print(f"  Unique types: {', '.join(summary['unique_types'])}")
    print(f"  Methods used: {', '.join(summary['by_method'].keys())}")
    
    print("\n" + "=" * 60)


if __name__ == "__main__":
    test_ner()
